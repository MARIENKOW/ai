import { randomUUID } from "node:crypto";
import {
    ConflictException,
    Injectable,
    Logger,
    NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@/generated/prisma";
import { ValidationException } from "@/common/exception/validation.exception";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
    AiToolkitError,
    AiToolkitUnavailableError,
} from "@/infrastructure/ai-toolkit/ai-toolkit.error";
import { AiToolkitService } from "@/infrastructure/ai-toolkit/ai-toolkit.service";
import { AdminActor } from "@/modules/auth/auth.type";
import {
    assertPersonaAccess,
    personaAccessWhere,
} from "@/modules/persona/persona.access";
import {
    loraInclude,
    LoraWithData,
    mapLora,
} from "@/modules/persona/lora/lora.mapper";
import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { resolveConfig } from "@/modules/ai-models/registry/workflow";
import { TaskService } from "@/modules/task/task.service";
import {
    ACTIVE_TASK_STATUSES,
    LoraDto,
    LoraTrainerStateDto,
} from "@myorg/shared/dto";
import {
    finishLora,
    isJobActive,
    liveOf,
    LORA_REASON,
    reconcileLora,
    requestJobStop,
    syncLoraFiles,
    waitJobSettled,
} from "@/modules/task/handlers/lora-sync";
import {
    CreateLoraDtoInput,
    CreateLoraDtoOutput,
    LORA_MIN_IMAGES,
    TrainLoraTaskParams,
    UpdateLoraDtoOutput,
} from "@myorg/shared/form";
import { I18nService } from "nestjs-i18n";
import { MessageKeyType, MessageStructure } from "@myorg/shared/i18n";
import { defaultSamplePrompts, suggestTriggerWord } from "@myorg/shared/utils";

/** «Остановить»: сколько ждём подтверждения от AI-Toolkit (дальше — «останавливается», закроется сама) */
const STOP_CONFIRM_MS = 20_000;

/**
 * LoRA персоны. Создание = сразу обучение (как генерация): снимок набора и настроек,
 * запись LoRA и задача «Обучение LoRA». Дальше — список с чекпоинтами и тестовыми фото,
 * выбор чекпоинта, «Остановить», удаление (вместе с файлами в AI-Toolkit и тестовыми фото).
 * «Продолжить» — через задачу (tasks/:id/resume). Права — через персону: владелец — свои, SUPERADMIN — все.
 */
@Injectable()
export class LoraService {
    private readonly logger = new Logger(LoraService.name);

    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private aiToolkit: AiToolkitService,
        private aiModels: AiModelsService,
        private aiParams: AiModelParamsService,
        private tasks: TaskService,
        private i18n: I18nService<MessageStructure>,
    ) {}

    /**
     * Список LoRA персоны (новые сверху). Сначала сверяем с AI-Toolkit (reconcile): «учащиеся» —
     * если наша задача за ними уже не следит или AI-Toolkit уже закончил, статус и файлы берутся
     * у него; остановленные у нас, но живые у него — показываем правду (и снимаем с его очереди).
     */
    async getAll(actor: AdminActor, personaId: string): Promise<LoraDto[]> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        const live = await this.reconcile({ personaId });
        const loras = await this.prisma.lora.findMany({
            where: { personaId },
            include: loraInclude,
            orderBy: { createdAt: "desc" },
        });
        return this.mapMany(loras, live);
    }

    async get(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<LoraDto> {
        await this.find(actor, personaId, id);
        const live = await this.reconcile({ id });
        const [dto] = await this.mapMany(
            [await this.find(actor, personaId, id)],
            live,
        );
        return dto;
    }

    /**
     * «Начать обучение»: снимок набора (фото по порядку, подписи), триггер-слова, настроек
     * (мои + «Настроить» на этот запуск) — запись LoRA и задача. AI-Toolkit закрыт / обучение
     * не подключено — откажет TaskService (assertCanStart), LoRA тогда не остаётся.
     */
    async create(
        actor: AdminActor,
        personaId: string,
        body: CreateLoraDtoOutput,
    ): Promise<LoraDto> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        const { name, note, baseModelId, datasetId, samplePrompts, settings } =
            body;

        const model = getModel(baseModelId);
        if (
            !model ||
            !(await this.aiModels.isAvailable(baseModelId, ["LORA_TRAINING"]))
        ) {
            this.fieldError("baseModelId", "form.lora.baseModel.unavailable");
        }
        const dataset = await this.prisma.personaDataset.findFirst({
            where: { id: datasetId, personaId, kind: "REGULAR" },
            include: {
                images: {
                    orderBy: { position: "asc" },
                    select: { id: true, caption: true },
                },
            },
        });
        if (!dataset) {
            this.fieldError("datasetId", "form.lora.dataset.notFound");
        }
        if (dataset.images.length < LORA_MIN_IMAGES) {
            this.rootError("form.lora.dataset.tooFew", {
                min: LORA_MIN_IMAGES,
                count: dataset.images.length,
            });
        }
        await this.assertDatasetFree(datasetId);

        const config = await this.aiParams.effectiveWith(
            baseModelId,
            actor.admin.id,
            "LORA_TRAINING",
            settings,
        );
        const triggerWord =
            body.triggerWord || (await this.suggestFor(personaId));
        const id = randomUUID();
        const images = dataset.images.map((i) => ({
            imageId: i.id,
            caption: i.caption ?? "",
        }));
        const prompts = samplePrompts?.length
            ? samplePrompts
            : defaultSamplePrompts(triggerWord);

        await this.prisma.lora.create({
            data: {
                id,
                name,
                note: note || null,
                personaId,
                baseModelId,
                triggerWord,
                datasetId,
                datasetName: dataset.name,
                images: images,
                imageCount: images.length,
                config: config,
                samplePrompts: prompts,
                // Имя задачи / папки / файлов в AI-Toolkit — уникально
                jobName: `${triggerWord}_${id.slice(0, 8)}`,
                totalSteps: Number(resolveConfig(model, config).trainSteps),
            },
        });

        const params: TrainLoraTaskParams = {
            loraId: id,
            baseModelId,
            triggerWord,
            datasetId,
            datasetName: dataset.name,
            images,
            config,
            samplePrompts: prompts,
        };
        try {
            const task = await this.tasks.create(
                actor,
                "TRAIN_LORA",
                params,
                personaId,
            );
            // Задача могла уже начаться и записать себя сама — не страшно
            await this.prisma.lora.update({
                where: { id },
                data: { taskId: task.id },
            });
        } catch (error) {
            // Задачу не поставили (AI-Toolkit закрыт, настройки не разрешены…) — LoRA не нужна
            await this.prisma.lora.delete({ where: { id } }).catch(() => {});
            throw error;
        }
        return this.get(actor, personaId, id);
    }

    /** Имя, заметка, чекпоинт — «наша LoRA» (null — последний) */
    async update(
        actor: AdminActor,
        personaId: string,
        id: string,
        { name, note, selectedStep, strength }: UpdateLoraDtoOutput,
    ): Promise<LoraDto> {
        const lora = await this.find(actor, personaId, id);
        if (
            selectedStep !== undefined &&
            selectedStep !== null &&
            !lora.checkpoints.some((c) => c.step === selectedStep)
        ) {
            throw new ValidationException<UpdateLoraDtoOutput>({
                fields: { selectedStep: ["form.lora.selectedStep.notFound"] },
            });
        }
        await this.prisma.lora.update({
            where: { id },
            data: {
                ...(name !== undefined && { name }),
                ...(note !== undefined && { note: note || null }),
                ...(selectedStep !== undefined && { selectedStep }),
                ...(strength !== undefined && { strength }),
            },
        });
        return this.get(actor, personaId, id);
    }

    /**
     * «Остановить» — по-настоящему, а не только у нас:
     * 1) нашу задачу отменяем (если ещё идёт) — первой, чтобы LoRA закрылась как «остановлено вручную»;
     * 2) задачу AI-Toolkit — по её состоянию: в очереди — снимаем с очереди (его обычный stop оставил
     *    бы её там, и очередь сама запустила бы её позже), учится — мягко (сохранит последний чекпоинт);
     * 3) ждём подтверждения AI-Toolkit (до STOP_CONFIRM_MS): остановилась — LoRA «остановлена»;
     *    ещё сохраняет — LoRA остаётся «учится» с «останавливается» и закроется сама при сверке.
     * Работает и для LoRA, которую сайт уже считает остановленной, а AI-Toolkit — нет.
     * AI-Toolkit не отвечает — отказ (иначе он учил бы дальше). Потом можно «Продолжить» (задача).
     */
    async stop(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<LoraDto> {
        const lora = await this.find(actor, personaId, id);
        const task = lora.taskId
            ? await this.prisma.task.findUnique({
                  where: { id: lora.taskId },
                  select: { status: true },
              })
            : null;
        const taskActive =
            !!task && ACTIVE_TASK_STATUSES.some((s) => s === task.status);
        const jobId = lora.jobId;
        const job = jobId
            ? await this.trainer(() => this.aiToolkit.getJob(jobId))
            : null;
        const jobActive = !!job && isJobActive(job);
        if (lora.status !== "TRAINING" && !taskActive && !jobActive) {
            return this.get(actor, personaId, id);
        }

        if (taskActive) {
            await this.tasks.cancel(actor, lora.taskId!).catch(() => undefined); // успела закончиться — не страшно
        }
        let settled = job;
        if (job && jobActive) {
            settled = await this.trainer(async () => {
                await requestJobStop(this.aiToolkit, job);
                return waitJobSettled(this.aiToolkit, job.id, STOP_CONFIRM_MS);
            });
        }
        // Ещё сохраняет чекпоинт — не врём «остановлено»: карточка покажет «останавливается»
        if (settled && isJobActive(settled)) {
            return this.get(actor, personaId, id);
        }

        // Что успело появиться до остановки
        if (jobId) {
            await syncLoraFiles(this.deps, lora.id, jobId).catch(
                () => undefined,
            );
        }
        await finishLora(this.prisma, lora.id, "CANCELLED", {
            error: LORA_REASON.CANCELLED,
            ...(settled && { lastStep: Math.max(lora.lastStep, settled.step) }),
        });
        return this.get(actor, personaId, id);
    }

    async delete(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<void> {
        await this.find(actor, personaId, id);
        const where = { id };
        await this.assertCanRemove(where);
        await this.remove(where, true);
    }

    /**
     * Можно ли удалить LoRA (персону): ни одна не учится, а файлы в AI-Toolkit
     * удалить есть кому — иначе они остались бы на диске без хозяина
     */
    async assertCanRemove(where: Prisma.LoraWhereInput): Promise<void> {
        const loras = await this.prisma.lora.findMany({
            where,
            select: { status: true, jobId: true, taskId: true },
        });
        const taskIds = loras.flatMap((l) => (l.taskId ? [l.taskId] : []));
        const activeTasks = taskIds.length
            ? await this.prisma.task.count({
                  where: {
                      id: { in: taskIds },
                      status: { in: [...ACTIVE_TASK_STATUSES] },
                  },
              })
            : 0;
        if (activeTasks > 0 || loras.some((l) => l.status === "TRAINING")) {
            throw new ConflictException("lora.training");
        }
        if (loras.some((l) => l.jobId) && !(await this.aiToolkit.isOnline())) {
            throw new ConflictException("lora.trainerOffline");
        }
    }

    /**
     * Удалить LoRA с файлами: задачи в AI-Toolkit (папка с LoRA и чекпоинтами),
     * тестовые фото у нас, записи. strict — AI-Toolkit не отвечает → ошибка;
     * иначе только предупреждение в лог (удаление аккаунта админа не должно застревать).
     */
    async remove(where: Prisma.LoraWhereInput, strict: boolean): Promise<void> {
        const loras = await this.prisma.lora.findMany({
            where,
            select: {
                id: true,
                jobId: true,
                samples: { select: { imageId: true } },
            },
        });
        if (loras.length === 0) return;

        for (const l of loras) {
            if (l.jobId) await this.deleteJob(l.jobId, strict);
        }

        const imageIds = loras.flatMap((l) => l.samples.map((s) => s.imageId));
        const images = await this.prisma.image.findMany({
            where: { id: { in: imageIds } },
            select: { entityType: true, filename: true },
        });
        const ids = loras.map((l) => l.id);
        await this.prisma.$transaction([
            // LoraSample держит фото с onDelete: Restrict — удаляем его первым
            this.prisma.loraSample.deleteMany({
                where: { loraId: { in: ids } },
            }),
            this.prisma.loraCheckpoint.deleteMany({
                where: { loraId: { in: ids } },
            }),
            this.prisma.lora.deleteMany({ where: { id: { in: ids } } }),
            this.prisma.image.deleteMany({ where: { id: { in: imageIds } } }),
        ]);
        await this.image.removeFiles(images);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /** Для общих помощников (lora-sync.ts): файлы и статус LoRA */
    private get deps() {
        return {
            prisma: this.prisma,
            image: this.image,
            aiToolkit: this.aiToolkit,
        };
    }

    /** Сверить LoRA с AI-Toolkit; состояние у него — для карточек */
    private async reconcile(
        where: Prisma.LoraWhereInput,
    ): Promise<Map<string, LoraTrainerStateDto | null>> {
        const training = await this.prisma.lora.findMany({
            where: { ...where, status: "TRAINING" },
            select: {
                id: true,
                jobId: true,
                totalSteps: true,
                lastStep: true,
                createdAt: true,
                task: { select: { status: true, error: true } },
            },
        });
        const live = new Map<string, LoraTrainerStateDto | null>();
        for (const l of training) {
            live.set(
                l.id,
                await reconcileLora(this.deps, l, l.task).catch(
                    (error: unknown) => {
                        this.logger.warn(
                            `LoRA reconcile failed (${l.id})`,
                            error,
                        );
                        return null;
                    },
                ),
            );
        }
        await this.reconcileDetached(where, live);
        return live;
    }

    /**
     * LoRA, которую сайт уже не учит (остановлена, ошибка, готова) и за которой не следит
     * наша задача, — а у AI-Toolkit её задача ещё в работе (например, осталась в его очереди
     * после старой остановки). В очереди — снимаем с очереди: иначе она запустится сама, когда
     * очередь освободится. Учится — не трогаем (могли запустить в самом AI-Toolkit), но
     * показываем на карточке с «Остановить». AI-Toolkit не отвечает — пропускаем.
     */
    private async reconcileDetached(
        where: Prisma.LoraWhereInput,
        live: Map<string, LoraTrainerStateDto | null>,
    ): Promise<void> {
        const loras = await this.prisma.lora.findMany({
            where: {
                ...where,
                status: { not: "TRAINING" },
                jobId: { not: null },
            },
            select: {
                id: true,
                jobId: true,
                totalSteps: true,
                task: { select: { status: true } },
            },
        });
        const detached = loras.filter(
            (l) =>
                !l.task ||
                !ACTIVE_TASK_STATUSES.some((s) => s === l.task!.status),
        );
        if (detached.length === 0) return;

        let jobs;
        try {
            jobs = await this.aiToolkit.listActiveJobs();
        } catch (error) {
            if (!(error instanceof AiToolkitUnavailableError)) {
                this.logger.warn("AI-Toolkit active jobs check failed", error);
            }
            return;
        }
        for (const l of detached) {
            const job = jobs.find((j) => j.id === l.jobId);
            if (!job) continue;
            if (job.status === "queued") {
                this.logger.warn(
                    `LoRA ${l.id} is not training, but its AI-Toolkit job ${job.id} was still queued — removing it from the queue`,
                );
                const removed = await this.aiToolkit
                    .markStopped(job.id)
                    .then(() => true)
                    .catch((error: unknown) => {
                        this.logger.warn(
                            `AI-Toolkit job ${job.id} dequeue failed`,
                            error,
                        );
                        return false;
                    });
                if (removed) continue;
            }
            live.set(l.id, liveOf(job, l.totalSteps));
        }
    }

    /**
     * Набор не занят подписями / генерацией — иначе снимок подписей был бы неполным.
     * Несколько LoRA учиться могут: AI-Toolkit ставит их в свою очередь.
     */
    private async assertDatasetFree(datasetId: string): Promise<void> {
        const busy = await this.prisma.task.count({
            where: {
                type: {
                    in: ["DESCRIBE_DATASET_IMAGES", "GENERATE_DATASET_IMAGES"],
                },
                status: { in: [...ACTIVE_TASK_STATUSES] },
                params: { path: ["datasetId"], equals: datasetId },
            },
        });
        if (busy > 0) throw new ConflictException("lora.datasetBusy");
    }

    /** Ошибка поля формы «Обучить LoRA» */
    private fieldError(
        field: keyof CreateLoraDtoInput,
        key: MessageKeyType,
    ): never {
        throw new ValidationException<CreateLoraDtoInput>({
            fields: { [field]: [key] },
        });
    }

    /** Отказ с текстом над кнопкой «Начать обучение» */
    private rootError(
        key: MessageKeyType,
        args?: Record<string, string | number>,
    ): never {
        throw new ValidationException<CreateLoraDtoInput>({
            root: [
                {
                    message: this.i18n.t(key as never, { args }),
                    type: "error",
                    data: { key, ...args },
                },
            ],
        });
    }

    /** Триггер-слово по имени персоны (если не задали своё) */
    private async suggestFor(personaId: string): Promise<string> {
        const persona = await this.prisma.persona.findUniqueOrThrow({
            where: { id: personaId },
            select: { name: true },
        });
        return suggestTriggerWord(persona.name);
    }

    /** Вызов AI-Toolkit для действия пользователя: не отвечает — понятный отказ */
    private async trainer<T>(fn: () => Promise<T>): Promise<T> {
        try {
            return await fn();
        } catch (error) {
            if (error instanceof AiToolkitUnavailableError) {
                throw new ConflictException("lora.trainerOffline");
            }
            throw error;
        }
    }

    /** Задача в AI-Toolkit с папкой результатов; её уже нет (404) — ничего страшного */
    private async deleteJob(jobId: string, strict: boolean): Promise<void> {
        try {
            await this.aiToolkit.deleteJob(jobId);
        } catch (error) {
            if (error instanceof AiToolkitError && error.status === 404) return;
            if (strict && error instanceof AiToolkitUnavailableError) {
                throw new ConflictException("lora.trainerOffline");
            }
            if (strict) throw error;
            this.logger.warn(
                `Failed to delete AI-Toolkit job ${jobId} — its files stay on disk`,
                error,
            );
        }
    }

    private async find(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<LoraWithData> {
        const lora = await this.prisma.lora.findFirst({
            where: {
                id,
                personaId,
                persona: personaAccessWhere(actor, personaId),
            },
            include: loraInclude,
        });
        if (!lora) throw new NotFoundException();
        return lora;
    }

    private async mapMany(
        loras: LoraWithData[],
        live: Map<string, LoraTrainerStateDto | null>,
    ): Promise<LoraDto[]> {
        const bases = await this.aiModels.resolve(
            loras.map((l) => l.baseModelId),
        );
        return loras.map((l) =>
            mapLora(
                l,
                {
                    id: l.baseModelId,
                    ...(bases.get(l.baseModelId) ?? {
                        name: l.baseModelId,
                        available: false,
                    }),
                },
                live.get(l.id) ?? null,
            ),
        );
    }
}
