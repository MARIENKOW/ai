import { extname, posix, win32 } from "node:path";
import { Logger } from "@nestjs/common";
import { FileEntityType, Prisma } from "@/generated/prisma";
import {
    AiToolkitError,
    AiToolkitUnavailableError,
} from "@/infrastructure/ai-toolkit/ai-toolkit.error";
import { AiToolkitService } from "@/infrastructure/ai-toolkit/ai-toolkit.service";
import { AiToolkitJob } from "@/infrastructure/ai-toolkit/ai-toolkit.types";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { bufferAsUpload } from "@/modules/persona/dataset/dataset.storage";
import { LoraTrainerStateDto, TaskStatus } from "@myorg/shared/dto";

/**
 * Общее для задачи «Обучение LoRA» и сверки LoRA при открытии списка:
 * забрать чекпоинты и тестовые фото из AI-Toolkit, закрыть LoRA с причиной,
 * узнать по самому AI-Toolkit, что с обучением, если наша задача уже не следит.
 */

export interface LoraSyncDeps {
    prisma: PrismaService;
    image: ImageService;
    aiToolkit: AiToolkitService;
}

const logger = new Logger("LoraSync");

/** Тестовые фото храним в WebP — их десятки на LoRA */
const SAMPLE_PROCESSING = { mode: "webp", quality: 90 } as const;
const LOG_TAIL_CHARS = 6_000;

/** Причины остановки / ошибки LoRA — ключи перевода (показывает интерфейс) */
export const LORA_REASON = {
    FAILED: "tasks.error.trainingFailed",
    LOST: "tasks.error.trainingLost",
    CANCELLED: "pages.admin.personas.lorasTab.reason.cancelled",
    STOPPED_IN_TRAINER: "pages.admin.personas.lorasTab.reason.stoppedInTrainer",
    NOT_STARTED: "pages.admin.personas.lorasTab.reason.notStarted",
} as const;

/** Итоговая LoRA: «{jobName}.safetensors»; чекпоинт: «{jobName}_000000250.safetensors» */
export const checkpointStep = (
    file: string,
    jobName: string,
    totalSteps: number,
): number | null => {
    if (!file.startsWith(jobName) || !file.endsWith(".safetensors")) {
        return null;
    }
    const rest = file.slice(jobName.length, -".safetensors".length);
    if (rest === "") return totalSteps;
    const m = /^_(\d{9})$/.exec(rest);
    return m ? Number(m[1]) : null;
};

/** Тестовое фото: «{время}__{шаг 9 цифр}_{номер промпта}.jpg» */
export const sampleKey = (
    file: string,
): { step: number; promptIndex: number } | null => {
    const m = /__(\d{9})_(\d+)\.(jpe?g|png|webp)$/i.exec(file);
    return m ? { step: Number(m[1]), promptIndex: Number(m[2]) } : null;
};

/** Имя файла из пути на машине с AI-Toolkit (там может быть и Windows) */
export const baseName = (path: string): string =>
    path.includes("\\") ? win32.basename(path) : posix.basename(path);

const mimeOf = (name: string): string => {
    const ext = extname(name).toLowerCase();
    if (ext === ".png") return "image/png";
    if (ext === ".webp") return "image/webp";
    return "image/jpeg";
};

/** Новые чекпоинты (записи) и тестовые фото (копии к нам) — уже забранные пропускаем */
export async function syncLoraFiles(
    deps: LoraSyncDeps,
    loraId: string,
    jobId: string,
): Promise<void> {
    await importLoraFiles(
        deps,
        loraId,
        await deps.aiToolkit.listFiles(jobId),
        await deps.aiToolkit.listSamples(jobId),
    );
}

/**
 * Чекпоинты и тестовые фото по готовым спискам файлов из папки результатов AI-Toolkit
 * (syncLoraFiles — из его API по задаче; импорт старого обучения — из списка папки)
 */
export async function importLoraFiles(
    deps: LoraSyncDeps,
    loraId: string,
    files: { path: string; size?: number | null }[],
    samples: string[],
): Promise<void> {
    const lora = await deps.prisma.lora.findUnique({
        where: { id: loraId },
        select: {
            jobName: true,
            totalSteps: true,
            checkpoints: { select: { step: true } },
            samples: { select: { step: true, promptIndex: true } },
        },
    });
    if (!lora) return;

    const known = new Set(lora.checkpoints.map((c) => c.step));
    const checkpoints = files.flatMap((f) => {
        const name = baseName(f.path);
        const step = checkpointStep(name, lora.jobName, lora.totalSteps);
        return step === null || known.has(step)
            ? []
            : [
                  {
                      loraId,
                      step,
                      // Имя для ComfyUI: папка результатов AI-Toolkit — доп. папка loras
                      file: `${lora.jobName}/${name}`,
                      size: f.size,
                  },
              ];
    });
    if (checkpoints.length > 0) {
        await deps.prisma.loraCheckpoint.createMany({
            data: checkpoints,
            skipDuplicates: true,
        });
    }

    const have = new Set(lora.samples.map((s) => `${s.step}:${s.promptIndex}`));
    for (const path of samples) {
        const key = sampleKey(baseName(path));
        if (!key || have.has(`${key.step}:${key.promptIndex}`)) continue;
        await saveSample(deps, loraId, path, key);
        have.add(`${key.step}:${key.promptIndex}`);
    }
}

async function saveSample(
    deps: LoraSyncDeps,
    loraId: string,
    path: string,
    key: { step: number; promptIndex: number },
): Promise<void> {
    const buffer = await deps.aiToolkit.download(path);
    const name = baseName(path);
    const image = await deps.image.upload(
        bufferAsUpload(buffer, name, mimeOf(name)),
        FileEntityType.LORA_SAMPLE,
        SAMPLE_PROCESSING,
    );
    try {
        await deps.prisma.loraSample.create({
            data: { loraId, ...key, imageId: image.id },
        });
    } catch (error) {
        // LoRA удалили или фото уже забрали параллельно — копия не нужна
        await deps.image.delete(image.id).catch(() => undefined);
        if (
            !(error instanceof Prisma.PrismaClientKnownRequestError) ||
            error.code !== "P2002"
        ) {
            throw error;
        }
    }
}

/**
 * Закрыть LoRA (только если она ещё «учится» — первый закрывший побеждает):
 * статус, причина (ключ перевода) и сырая ошибка, последний шаг
 */
export async function finishLora(
    prisma: PrismaService,
    loraId: string,
    status: "READY" | "FAILED" | "CANCELLED",
    extra: {
        error?: string;
        errorData?: Record<string, unknown>;
        lastStep?: number;
    } = {},
): Promise<void> {
    await prisma.lora.updateMany({
        where: { id: loraId, status: "TRAINING" },
        data: {
            status,
            finishedAt: new Date(),
            ...(status !== "READY" && extra.error && { error: extra.error }),
            ...(extra.errorData && {
                errorData: extra.errorData as Prisma.InputJsonObject,
            }),
            ...(extra.lastStep !== undefined && { lastStep: extra.lastStep }),
        },
    });
}

/**
 * «Продолжить» обучение (или сам перезапуск после выключения компьютера с AI-Toolkit):
 * LoRA снова «учится» — ошибка и время окончания стираются, чекпоинты остаются
 */
export async function reopenLora(
    prisma: PrismaService,
    loraId: string,
): Promise<void> {
    await prisma.lora.updateMany({
        where: { id: loraId, status: { in: ["FAILED", "CANCELLED"] } },
        data: {
            status: "TRAINING",
            finishedAt: null,
            error: null,
            errorData: Prisma.DbNull,
        },
    });
}

/** Последний шаг, который видели у AI-Toolkit (для «остановлена на шаге N») */
export async function saveLastStep(
    prisma: PrismaService,
    loraId: string,
    step: number,
): Promise<void> {
    await prisma.lora.updateMany({
        where: { id: loraId, lastStep: { lt: step } },
        data: { lastStep: step },
    });
}

// ── Остановка задачи AI-Toolkit ──────────────────────────────────────────────

/** Задача AI-Toolkit ещё «в работе»: в очереди, учится или останавливается */
export const isJobActive = (job: AiToolkitJob): boolean =>
    ["queued", "running", "stopping"].includes(job.status);

const JOB_POLL_MS = 2_000;

/**
 * Попросить AI-Toolkit остановить задачу так, чтобы она точно не пошла дальше:
 * в очереди — снять с очереди (его обычный stop оставляет её «в очереди» — и очередь
 * потом сама её запускает, когда освободится); учится — мягко (сохранит последний
 * чекпоинт); уже останавливается или закончена — ничего
 */
export async function requestJobStop(
    aiToolkit: AiToolkitService,
    job: AiToolkitJob,
): Promise<void> {
    if (job.status === "queued") {
        await aiToolkit.markStopped(job.id);
    } else if (job.status === "running") {
        await aiToolkit.stopJob(job.id);
    }
}

/** Ждать, пока задача AI-Toolkit перестанет быть «в работе» (не дольше timeoutMs); null — её нет */
export async function waitJobSettled(
    aiToolkit: AiToolkitService,
    jobId: string,
    timeoutMs: number,
): Promise<AiToolkitJob | null> {
    const until = Date.now() + timeoutMs;
    for (;;) {
        const job = await aiToolkit.getJob(jobId);
        if (!job || !isJobActive(job) || Date.now() >= until) return job;
        await new Promise((r) => setTimeout(r, JOB_POLL_MS));
    }
}

/**
 * Остановить задачу AI-Toolkit наверняка: попросить (requestJobStop), дождаться;
 * не остановилась за timeoutMs — убить процесс. Возвращает задачу после этого
 * (null — её нет). AI-Toolkit не отвечает — AiToolkitUnavailableError.
 */
export async function haltJob(
    aiToolkit: AiToolkitService,
    jobId: string,
    timeoutMs: number,
): Promise<AiToolkitJob | null> {
    const job = await aiToolkit.getJob(jobId);
    if (!job || !isJobActive(job)) return job;
    await requestJobStop(aiToolkit, job);
    const settled = await waitJobSettled(aiToolkit, jobId, timeoutMs);
    if (!settled || !isJobActive(settled)) return settled;

    logger.warn(
        `AI-Toolkit job ${jobId} is still ${settled.status} ${timeoutMs / 1000}s after stop — killing it`,
    );
    try {
        await aiToolkit.killJob(jobId);
    } catch (error) {
        // Старый AI-Toolkit без «kill» — хотя бы пометить остановленной (очередь её не тронет)
        if (!(error instanceof AiToolkitError && error.status === 404)) {
            throw error;
        }
        await aiToolkit.markStopped(jobId);
    }
    return aiToolkit.getJob(jobId);
}

/** Состояние задачи AI-Toolkit → то, что показываем у LoRA */
export const liveOf = (
    job: AiToolkitJob,
    totalSteps: number,
): LoraTrainerStateDto => ({
    state:
        job.status === "queued"
            ? "queued"
            : job.status === "stopping"
              ? "stopping"
              : "running",
    step: job.step,
    totalSteps: job.total_steps ?? totalSteps,
    info: job.info || null,
    speed: job.speed_string || null,
});

const ACTIVE: readonly TaskStatus[] = ["QUEUED", "RUNNING"];
/** LoRA без задачи моложе этого — задачу ещё ставят, не закрываем */
const JUST_CREATED_MS = 60_000;

/**
 * Сверка «учащейся» LoRA с AI-Toolkit, когда наша задача уже не следит за ней
 * (упала, прервана, отменена в очереди) — или AI-Toolkit уже закончил:
 * закончил — «готова» и файлы; ошибка — «ошибка» с его сообщением и логом;
 * остановили — «остановлена»; задачу у него удалили — «ошибка».
 * Ещё идёт — возвращаем его состояние (шаг, этап), а если нашу задачу отменили — останавливаем.
 * AI-Toolkit не отвечает — «offline», статус не трогаем.
 */
export async function reconcileLora(
    deps: LoraSyncDeps,
    lora: {
        id: string;
        jobId: string | null;
        totalSteps: number;
        lastStep: number;
        createdAt: Date;
    },
    task: { status: TaskStatus; error: string | null } | null,
): Promise<LoraTrainerStateDto | null> {
    const taskActive = !!task && ACTIVE.includes(task.status);

    if (!lora.jobId) {
        // Задача ещё дойдёт до запуска — ждём её; задачу только что ставят (LoRA создана
        // чуть раньше задачи) — тоже ждём
        if (taskActive) return null;
        if (!task && Date.now() - lora.createdAt.getTime() < JUST_CREATED_MS) {
            return null;
        }
        await finishLora(
            deps.prisma,
            lora.id,
            task?.status === "CANCELLED" ? "CANCELLED" : "FAILED",
            {
                error:
                    task?.status === "CANCELLED"
                        ? LORA_REASON.CANCELLED
                        : (task?.error ?? LORA_REASON.NOT_STARTED),
            },
        );
        return null;
    }

    let job: AiToolkitJob | null;
    try {
        job = await deps.aiToolkit.getJob(lora.jobId);
    } catch (error) {
        if (error instanceof AiToolkitUnavailableError) {
            return {
                state: "offline",
                step: lora.lastStep,
                totalSteps: lora.totalSteps,
                info: null,
                speed: null,
            };
        }
        throw error;
    }
    if (!job) {
        await finishLora(deps.prisma, lora.id, "FAILED", {
            error: LORA_REASON.LOST,
            errorData: { jobId: lora.jobId },
        });
        return null;
    }

    const final = ["completed", "error", "stopped"].includes(job.status);
    // Файлы — и у идущего обучения (задача не следит), и у законченного
    if (final || !taskActive) {
        await syncLoraFiles(deps, lora.id, lora.jobId).catch((error) =>
            logger.warn(`LoRA files sync failed (${lora.id})`, error),
        );
    }
    await saveLastStep(deps.prisma, lora.id, job.step);

    if (job.status === "completed") {
        await finishLora(deps.prisma, lora.id, "READY", {
            lastStep: job.step,
        });
        return null;
    }
    if (job.status === "error") {
        await finishLora(deps.prisma, lora.id, "FAILED", {
            error: LORA_REASON.FAILED,
            errorData: {
                info: job.info,
                step: job.step,
                log: await deps.aiToolkit.getLogTail(
                    lora.jobId,
                    LOG_TAIL_CHARS,
                ),
            },
            lastStep: job.step,
        });
        return null;
    }
    if (job.status === "stopped") {
        await finishLora(deps.prisma, lora.id, "CANCELLED", {
            error:
                task?.status === "CANCELLED"
                    ? LORA_REASON.CANCELLED
                    : LORA_REASON.STOPPED_IN_TRAINER,
            lastStep: job.step,
        });
        return null;
    }
    // Ещё идёт, а нашу задачу отменили, пока она ждала очереди, — останавливаем и у него
    // (в очереди — снимаем с очереди, иначе она запустится сама, когда та освободится)
    if (task?.status === "CANCELLED" && job.status !== "stopping") {
        await requestJobStop(deps.aiToolkit, job).catch((error) =>
            logger.warn(`AI-Toolkit job ${job.id} stop failed`, error),
        );
        return { ...liveOf(job, lora.totalSteps), state: "stopping" };
    }
    return liveOf(job, lora.totalSteps);
}

export { LOG_TAIL_CHARS };
