import { env } from "@/config";
import { extname } from "node:path";
import { Injectable, Logger } from "@nestjs/common";
import {
    AiToolkitError,
    AiToolkitUnavailableError,
} from "@/infrastructure/ai-toolkit/ai-toolkit.error";
import { AiToolkitService } from "@/infrastructure/ai-toolkit/ai-toolkit.service";
import {
    AiToolkitJob,
    AiToolkitUploadFile,
} from "@/infrastructure/ai-toolkit/ai-toolkit.types";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { buildAiToolkitConfig } from "@/modules/ai-models/registry/training";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import { trainingConnected } from "@/modules/ai-models/registry/workflow";
import {
    finishLora,
    haltJob,
    LOG_TAIL_CHARS,
    LORA_REASON,
    reopenLora,
    saveLastStep,
    syncLoraFiles,
} from "@/modules/task/handlers/lora-sync";
import { serializeTaskError } from "@/modules/task/task.error";
import {
    sleep,
    TaskCancelledError,
    TaskContext,
    TaskError,
    TaskHandler,
    TaskLostError,
    TaskProgressUpdate,
} from "@/modules/task/task.types";
import {
    TrainLoraTaskParams,
    TrainLoraTaskParamsSchema,
} from "@myorg/shared/form";

/** Опрос AI-Toolkit: прогресс — каждые 10 с, файлы (чекпоинты, тестовые фото) — раз в минуту */
const POLL_MS = 10_000;
const SYNC_MS = 60_000;
/** Сколько раз за запуск сами перезапускаем обучение, «упавшее» из-за пропажи AI-Toolkit */
const TRAINER_AUTO_RESTARTS = 3;
/** После «Остановить»: ждём, пока AI-Toolkit сохранит последний чекпоинт */
const STOP_WAIT_MS = 3 * 60_000;
/** Фото набора за один запрос загрузки */
const UPLOAD_CHUNK = 8;
/** Что задача хранит в result: LoRA и задача AI-Toolkit — чтобы продолжить после перезапуска API */
export interface TrainLoraResult {
    loraId: string;
    /** id задачи в AI-Toolkit; null — ещё не создана (набор не загружен) */
    jobId: string | null;
    step: number;
    totalSteps: number;
}

const asResult = (value: unknown): TrainLoraResult | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }
    const r = value as Partial<TrainLoraResult>;
    return typeof r.loraId === "string"
        ? {
              loraId: r.loraId,
              jobId: typeof r.jobId === "string" ? r.jobId : null,
              step: typeof r.step === "number" ? r.step : 0,
              totalSteps: typeof r.totalSteps === "number" ? r.totalSteps : 0,
          }
        : null;
};

type Ctx = TaskContext<TrainLoraTaskParams>;

/**
 * Обучить LoRA персоны в AI-Toolkit (запись LoRA создаёт API вместе с задачей): загрузить набор
 * (фото + подписи с триггер-словом), создать и запустить задачу AI-Toolkit, опрашивать её —
 * прогресс, чекпоинты, тестовые фото. Само обучение идёт в AI-Toolkit: перезапуск API
 * его не прерывает — задача продолжает опрос (resumable). Отмена — мягкая остановка
 * (AI-Toolkit сохраняет последний чекпоинт); готовые чекпоинты остаются при любом исходе.
 */
@Injectable()
export class TrainLoraHandler implements TaskHandler<
    TrainLoraTaskParams,
    TrainLoraResult
> {
    readonly type = "TRAIN_LORA" as const;
    readonly paramsSchema = TrainLoraTaskParamsSchema;
    readonly resumable = true;
    private readonly logger = new Logger(TrainLoraHandler.name);

    /** Для общих помощников (lora-sync.ts): файлы и статус LoRA */
    private get deps() {
        return {
            prisma: this.prisma,
            image: this.image,
            aiToolkit: this.aiToolkit,
        };
    }

    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private aiToolkit: AiToolkitService,
        private aiModels: AiModelsService,
        private aiParams: AiModelParamsService,
    ) {}

    /**
     * «Не плодить»: AI-Toolkit закрыт, обучение для модели не подключено или выключено,
     * снимок настроек обучения больше не разрешён («Повторить») — задачу не создаём
     */
    async assertCanStart(params: TrainLoraTaskParams): Promise<void> {
        if (!(await this.aiToolkit.isOnline())) {
            throw new TaskError("tasks.error.trainerOfflineStart", {
                details: { url: this.aiToolkit.baseUrl },
            });
        }
        const model = getModel(params.baseModelId);
        if (
            !model ||
            !trainingConnected(model) ||
            !(await this.aiModels.isAvailable(model.id, ["LORA_TRAINING"]))
        ) {
            throw new TaskError("tasks.error.trainingNotConnected", {
                details: { modelId: params.baseModelId },
            });
        }
        const changes = await this.aiParams.diff(model.id, params.config);
        if (changes.length > 0) {
            throw new TaskError("tasks.error.settingsChanged", {
                details: {
                    changes: this.aiParams.formatChanges(model.id, changes),
                    modelId: model.id,
                },
            });
        }
    }

    async run(ctx: Ctx): Promise<TrainLoraResult> {
        const model = getModel(ctx.params.baseModelId);
        if (!model || !trainingConnected(model)) {
            throw new TaskError("tasks.error.trainingNotConnected");
        }
        const result =
            asResult(ctx.previousResult) ?? (await this.attachLora(ctx));
        await ctx.saveResult(result);
        // «Продолжить» после ошибки / остановки — LoRA снова «учится»
        await reopenLora(this.prisma, result.loraId);

        try {
            if (!result.jobId) {
                await this.startJob(ctx, model, result);
            } else if (ctx.resumed) {
                ctx.progress({
                    progress: this.percent(result),
                    stage: "tasks.stage.resuming",
                });
                await this.continueJob(ctx, result);
            }
            return await this.watch(ctx, result);
        } catch (error) {
            // Задачу забрал другой исполнитель: обучение в AI-Toolkit не трогаем — за ним следит он
            if (error instanceof TaskLostError) throw error;
            if (ctx.signal.aborted || error instanceof TaskCancelledError) {
                await this.stop(result);
                throw new TaskCancelledError();
            }
            const failure =
                error instanceof TaskError
                    ? error
                    : new TaskError("tasks.error.failed", { cause: error });
            // Сайт перестаёт следить — обучение в AI-Toolkit не должно остаться идти
            // или висеть в его очереди (запустилось бы само, когда та освободится)
            await this.halt(result);
            await finishLora(this.prisma, result.loraId, "FAILED", {
                error: failure.key,
                errorData: failure.details ?? serializeTaskError(error),
                lastStep: result.step,
            });
            throw failure;
        }
    }

    // ── Запуск ────────────────────────────────────────────────────────────────

    /** LoRA, которую создал API вместе с задачей: привязать к задаче (её удалили — отмена) */
    private async attachLora(ctx: Ctx): Promise<TrainLoraResult> {
        const lora = await this.prisma.lora.findUnique({
            where: { id: ctx.params.loraId },
            select: { id: true, totalSteps: true },
        });
        if (!lora) throw new TaskError("tasks.error.trainingModelGone");
        await this.prisma.lora.update({
            where: { id: lora.id },
            data: { taskId: ctx.taskId },
        });
        return {
            loraId: lora.id,
            jobId: null,
            step: 0,
            totalSteps: lora.totalSteps,
        };
    }

    /** Загрузить набор, создать и запустить задачу в AI-Toolkit */
    private async startJob(
        ctx: Ctx,
        model: ModelDefinition,
        result: TrainLoraResult,
    ): Promise<void> {
        const lora = await this.prisma.lora.findUnique({
            where: { id: result.loraId },
            select: { jobName: true },
        });
        if (!lora) throw new TaskError("tasks.error.trainingModelGone");
        const { jobName } = lora;
        const settings = await this.call(() => this.aiToolkit.getSettings());
        const datasetPath = await this.uploadDataset(ctx, jobName);

        const config = buildAiToolkitConfig(model, ctx.params.config, {
            name: jobName,
            trainingFolder: settings.TRAINING_FOLDER,
            datasetPath,
            triggerWord: ctx.params.triggerWord,
            samplePrompts: ctx.params.samplePrompts,
            modelsDir: env.AITOOLKIT_MODELS_DIR,
        });
        let job: AiToolkitJob;
        try {
            job = await this.call(() =>
                this.aiToolkit.createJob({
                    name: jobName,
                    config,
                    jobRef: ctx.taskId,
                    signal: ctx.signal,
                }),
            );
        } catch (error) {
            // Упали между созданием и сохранением id (перезапуск API) — берём уже созданную
            const existing =
                error instanceof AiToolkitError && error.status === 409
                    ? await this.aiToolkit.findJobByRef(ctx.taskId)
                    : null;
            if (!existing) throw error;
            job = existing;
        }

        result.jobId = job.id;
        await this.prisma.lora.update({
            where: { id: result.loraId },
            data: { jobId: job.id },
        });
        await ctx.saveResult(result);
        await this.call(() => this.aiToolkit.startJob(job.id, ctx.signal));
    }

    /**
     * Фото набора (копия для обучения, её нет — оригинал) + .txt с подписью; триггер-слово —
     * в начале подписи (без него LoRA не привяжется к слову). Удалённые фото пропускаем.
     */
    private async uploadDataset(ctx: Ctx, name: string): Promise<string> {
        const { images, triggerWord } = ctx.params;
        let path = "";
        let uploaded = 0;
        for (let start = 0; start < images.length; start += UPLOAD_CHUNK) {
            if (ctx.signal.aborted) throw new TaskCancelledError();
            ctx.progress({
                progress: 0,
                stage: "tasks.stage.trainingUpload",
                stageParams: { current: start, total: images.length },
            });
            const files: AiToolkitUploadFile[] = [];
            for (const [i, item] of images
                .slice(start, start + UPLOAD_CHUNK)
                .entries()) {
                const file = await this.readDatasetImage(item.imageId);
                if (!file) continue;
                const base = String(start + i + 1).padStart(4, "0");
                files.push(
                    {
                        name: `${base}${extname(file.filename) || ".png"}`,
                        data: file.buffer,
                        mimeType: file.mimeType,
                    },
                    {
                        name: `${base}.txt`,
                        data: Buffer.from(
                            withTrigger(item.caption, triggerWord),
                            "utf8",
                        ),
                        mimeType: "text/plain",
                    },
                );
                uploaded++;
            }
            if (files.length === 0) continue;
            path = await this.call(() =>
                this.aiToolkit.uploadDataset(name, files, ctx.signal),
            );
        }
        if (uploaded === 0) throw new TaskError("tasks.error.trainingNoImages");
        return path;
    }

    private async readDatasetImage(imageId: string) {
        const row = await this.prisma.datasetImage.findUnique({
            where: { id: imageId },
            select: { originalId: true, trainId: true },
        });
        if (!row) return null;
        return this.image
            .readFile(row.trainId ?? row.originalId)
            .catch(() => null);
    }

    /**
     * Продолжение (кнопка «Продолжить» или другой исполнитель после падения сайта): обучение
     * в AI-Toolkit идёт — просто следим; упало или остановлено (компьютер выключался, AI-Toolkit
     * перезапускали) — запускаем ту же задачу AI-Toolkit снова: он сам продолжит с последнего
     * сохранённого чекпоинта (та же папка результатов)
     */
    private async continueJob(
        ctx: Ctx,
        result: TrainLoraResult,
    ): Promise<void> {
        const job = await this.waitTrainer(ctx, result, () =>
            this.aiToolkit.getJob(result.jobId!, ctx.signal),
        );
        if (!job) {
            throw new TaskError("tasks.error.trainingLost", {
                details: { jobId: result.jobId },
            });
        }
        if (job.status === "error" || job.status === "stopped") {
            await this.restartJob(ctx, result, job);
        } else if (job.status === "queued") {
            // Ждёт очереди AI-Toolkit — убедиться, что очередь крутится (её могли остановить)
            await this.waitTrainer(ctx, result, () =>
                this.aiToolkit.startQueue(job.gpu_ids, ctx.signal),
            );
        }
    }

    /** Та же задача AI-Toolkit — снова в его очередь (продолжит с последнего чекпоинта) */
    private async restartJob(
        ctx: Ctx,
        result: TrainLoraResult,
        job: AiToolkitJob,
    ): Promise<void> {
        await ctx.ensureOwned();
        this.logger.warn(
            `Restarting AI-Toolkit job ${job.id} (was ${job.status} at step ${job.step}) — resumes from the last checkpoint`,
        );
        await reopenLora(this.prisma, result.loraId);
        await this.waitTrainer(ctx, result, () =>
            this.aiToolkit.startJob(job.id, ctx.signal),
        );
        ctx.progress({
            progress: this.percent(result),
            stage: "tasks.stage.trainingResuming",
            stageParams: { step: job.step },
        });
    }

    // ── Опрос ─────────────────────────────────────────────────────────────────

    private async watch(
        ctx: Ctx,
        result: TrainLoraResult,
    ): Promise<TrainLoraResult> {
        const jobId = result.jobId!;
        let offlineSince: number | null = null;
        let lastSync = 0;
        // AI-Toolkit пропадал (компьютер выключался / перезапускали): задача у него после этого
        // «упала» — не ошибка обучения, а обрыв; перезапускаем сами (продолжит с чекпоинта)
        let sawOffline = false;
        let autoRestarts = 0;

        for (;;) {
            if (ctx.signal.aborted) throw new TaskCancelledError();
            let job: AiToolkitJob | null;
            try {
                job = await this.aiToolkit.getJob(jobId, ctx.signal);
                offlineSince = null;
            } catch (error) {
                if (ctx.signal.aborted) throw new TaskCancelledError();
                if (!(error instanceof AiToolkitUnavailableError)) throw error;
                // AI-Toolkit пропал (компьютер выключился, его закрыли): ждём бесконечно, проверяя
                // сами каждые POLL_MS; вернулся — продолжаем (упавшее обучение перезапустим с чекпоинта)
                offlineSince ??= Date.now();
                sawOffline = true;
                ctx.progress({
                    progress: this.percent(result),
                    stage: "tasks.stage.trainerWaiting",
                    stageParams: { since: offlineSince },
                });
                await sleep(POLL_MS, ctx.signal);
                continue;
            }
            if (!job) {
                throw new TaskError("tasks.error.trainingLost", {
                    details: { jobId },
                });
            }

            result.step = job.step;
            result.totalSteps = job.total_steps ?? result.totalSteps;
            ctx.progress(this.stageOf(job, result));

            const done = ["completed", "error", "stopped"].includes(job.status);
            if (done || Date.now() - lastSync > SYNC_MS) {
                await syncLoraFiles(this.deps, result.loraId, jobId).catch(
                    (error: unknown) =>
                        this.logger.warn(
                            `LoRA files sync failed (${result.loraId})`,
                            error,
                        ),
                );
                await saveLastStep(this.prisma, result.loraId, job.step);
                lastSync = Date.now();
                await ctx.saveResult(result);
            }

            if (job.status === "completed") {
                await ctx.ensureOwned();
                await finishLora(this.prisma, result.loraId, "READY", {
                    lastStep: job.step,
                });
                return result;
            }
            if (
                job.status === "error" &&
                sawOffline &&
                autoRestarts < TRAINER_AUTO_RESTARTS
            ) {
                autoRestarts++;
                sawOffline = false;
                await this.restartJob(ctx, result, job);
                await sleep(POLL_MS, ctx.signal);
                continue;
            }
            if (job.status === "error") {
                throw new TaskError("tasks.error.trainingFailed", {
                    details: {
                        info: job.info,
                        step: job.step,
                        log: await this.aiToolkit.getLogTail(
                            jobId,
                            LOG_TAIL_CHARS,
                        ),
                    },
                });
            }
            // Остановили в интерфейсе AI-Toolkit — как наша отмена
            // (а если это наша «Остановить» успела раньше сигнала отмены — так и запишем)
            if (job.status === "stopped") {
                if (ctx.signal.aborted) throw new TaskCancelledError();
                await finishLora(this.prisma, result.loraId, "CANCELLED", {
                    error: LORA_REASON.STOPPED_IN_TRAINER,
                    lastStep: job.step,
                });
                throw new TaskCancelledError();
            }
            await sleep(POLL_MS, ctx.signal);
        }
    }

    private percent(result: TrainLoraResult): number {
        return result.totalSteps > 0
            ? Math.min(99, Math.floor((result.step / result.totalSteps) * 100))
            : 0;
    }

    private stageOf(
        job: AiToolkitJob,
        result: TrainLoraResult,
    ): TaskProgressUpdate {
        const progress = this.percent(result);
        if (job.status === "queued") {
            return { progress, stage: "tasks.stage.trainingQueued" };
        }
        if (job.status === "stopping") {
            return { progress, stage: "tasks.stage.trainingStopping" };
        }
        if (job.step === 0) {
            return {
                progress,
                stage: "tasks.stage.trainingStarting",
                stageParams: { info: job.info || "…" },
            };
        }
        const stageParams = { step: job.step, total: result.totalSteps };
        return job.speed_string
            ? {
                  progress,
                  stage: "tasks.stage.trainingSpeed",
                  stageParams: { ...stageParams, speed: job.speed_string },
              }
            : { progress, stage: "tasks.stage.training", stageParams };
    }

    // ── Завершение ────────────────────────────────────────────────────────────

    /**
     * Отмена: остановить в AI-Toolkit наверняка (в очереди — снять с очереди, учится — мягко,
     * дождаться сохранения чекпоинта, не остановилась — убить), забрать готовое
     */
    private async stop(result: TrainLoraResult): Promise<void> {
        await this.halt(result);
        await finishLora(this.prisma, result.loraId, "CANCELLED", {
            error: LORA_REASON.CANCELLED,
            lastStep: result.step,
        });
    }

    /** Остановить задачу AI-Toolkit (если есть и ещё в работе) и забрать её файлы; ошибки — в лог */
    private async halt(result: TrainLoraResult): Promise<void> {
        if (!result.jobId) return;
        const jobId = result.jobId;
        try {
            const job = await haltJob(this.aiToolkit, jobId, STOP_WAIT_MS);
            if (job) result.step = Math.max(result.step, job.step);
            await syncLoraFiles(this.deps, result.loraId, jobId);
        } catch (error) {
            // AI-Toolkit не отвечает: задача у него могла остаться в очереди — её снимет
            // сверка списка LoRA, когда он вернётся
            this.logger.warn(
                `Could not stop AI-Toolkit job ${jobId} cleanly`,
                error,
            );
        }
    }

    /** Вызов AI-Toolkit; не отвечает — ждём его бесконечно (проверяя сами), отмена — через signal */
    private async waitTrainer<T>(
        ctx: Ctx,
        result: TrainLoraResult,
        fn: () => Promise<T>,
    ): Promise<T> {
        let since: number | null = null;
        for (;;) {
            if (ctx.signal.aborted) throw new TaskCancelledError();
            try {
                return await fn();
            } catch (error) {
                if (!(error instanceof AiToolkitUnavailableError)) throw error;
                since ??= Date.now();
                ctx.progress({
                    progress: this.percent(result),
                    stage: "tasks.stage.trainerWaiting",
                    stageParams: { since },
                });
                await sleep(POLL_MS, ctx.signal);
            }
        }
    }

    /** Вызов AI-Toolkit; не отвечает — понятная ошибка с адресом */
    private async call<T>(fn: () => Promise<T>): Promise<T> {
        try {
            return await fn();
        } catch (error) {
            if (error instanceof AiToolkitUnavailableError) {
                throw new TaskError("tasks.error.trainerOffline", {
                    cause: error,
                    details: { url: this.aiToolkit.baseUrl },
                });
            }
            throw error;
        }
    }
}

/** Подпись для обучения: триггер-слово в начале (если его нет); пустая — только оно */
export const withTrigger = (caption: string, trigger: string): string => {
    const text = caption.trim();
    if (!text) return trigger;
    return new RegExp(`\\b${trigger}\\b`, "i").test(text)
        ? text
        : `${trigger}, ${text}`;
};
