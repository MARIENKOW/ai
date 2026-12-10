import { extname } from "node:path";
import {
    ComfyUiError,
    ComfyUiLostError,
    ComfyUiUnavailableError,
} from "@/infrastructure/comfyui/comfyui.error";
import { getModel } from "@/modules/ai-models/registry";
import {
    workflowFor,
    workflowNodeTypes,
} from "@/modules/ai-models/registry/workflow";
import { AiCapability } from "@myorg/shared/dto";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import {
    ComfyConnection,
    ComfyRunOptions,
    ComfyWorkflow,
} from "@/infrastructure/comfyui/comfyui.types";
import { serializeTaskError } from "@/modules/task/task.error";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
    TaskCancelledError,
    TaskContext,
    TaskError,
    TaskProgressUpdate,
} from "@/modules/task/task.types";

/**
 * Общее для задач, которые работают через ComfyUI (генерация, описание фото):
 * этапы ожидания, проверка перед стартом, понятные ошибки.
 */

/**
 * Этап при потере связи с ComfyUI: «жду» с номером попытки и временем следующей
 * (браузер показывает отсчёт); связь вернулась — обычный этап back
 */
export const connectionStage = (
    connection: ComfyConnection,
    progress: number,
    back: Omit<TaskProgressUpdate, "progress">,
): TaskProgressUpdate =>
    connection.state === "lost"
        ? {
              progress,
              stage: "tasks.stage.engineWaiting",
              stageParams: {
                  ...back.stageParams,
                  attempt: connection.attempt,
                  since: connection.since,
                  nextAt: connection.nextAt,
              },
          }
        : { progress, ...back };

/** Ошибка одного фото пакета: ключ для человека + сырая ошибка (жучок у плитки) */
export interface ItemFailure {
    error: string;
    errorData: Record<string, unknown>;
}

/** Ошибка ComfyUI на одном фото → его ItemFailure (остальные фото пакета идут дальше) */
export function itemFailure(
    comfy: ComfyUiService,
    error: unknown,
    details: Record<string, unknown> = {},
): ItemFailure {
    const failure = toComfyTaskError(comfy, error);
    return {
        error: failure.key,
        errorData: serializeTaskError(failure, details),
    };
}

/** Ошибки по фото из result (старое/битое — пусто) */
export const asFailures = (value: unknown): Record<number, ItemFailure> =>
    value && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<number, ItemFailure>)
        : {};

/**
 * Наше имя картинки в ComfyUI (папка site/, <задача>_<номер>): по нему готовое фото
 * находится, даже если ComfyUI перезапускали и он забыл задание
 */
export const outputName = (taskId: string, index: number) => ({
    subfolder: "site",
    prefix: `${taskId}_${index}`,
});

/** Всем SaveImage воркфлоу — наше имя (subfolder/prefix) */
export function setOutputName(
    workflow: ComfyWorkflow,
    name: { subfolder: string; prefix: string },
): ComfyWorkflow {
    for (const node of Object.values(workflow)) {
        if (node.class_type === "SaveImage") {
            node.inputs.filename_prefix = `${name.subfolder}/${name.prefix}`;
        }
    }
    return workflow;
}

/** «Не плодить»: ComfyUI закрыт — задачу не создаём (assertCanStart обработчика) */
export async function assertComfyOnline(comfy: ComfyUiService): Promise<void> {
    if (!(await comfy.isOnline())) {
        throw new TaskError("tasks.error.engineOfflineStart", {
            details: { url: comfy.baseUrl },
        });
    }
}

/**
 * «Не плодить»: в ComfyUI нет ноды, которая нужна воркфлоу модели (не установлен узел —
 * например, Florence-2 для подписей). ComfyUI не ответил на список — не мешаем, скажет запуск
 */
export async function assertNodesInstalled(
    comfy: ComfyUiService,
    modelId: string,
    capability: AiCapability,
): Promise<void> {
    const model = getModel(modelId);
    const wf = model && workflowFor(model, capability);
    if (!wf) return;
    const installed = await comfy.nodeTypes();
    if (!installed) return;
    const missing = workflowNodeTypes(wf).filter((t) => !installed.has(t));
    if (missing.length > 0) {
        throw new TaskError("tasks.error.nodeMissingStart", {
            details: { node: missing.join(", "), modelId, url: comfy.baseUrl },
        });
    }
}

/** Начало задачи: ComfyUI отвечает; нет — те же попытки переподключения, что посреди работы */
export async function waitComfyOnline(
    comfy: ComfyUiService,
    { signal, progress, onProbe }: TaskContext<unknown>,
): Promise<void> {
    try {
        await comfy.ensureOnline({
            signal,
            onProbe,
            onConnection: (connection) =>
                progress(
                    connectionStage(connection, 0, {
                        stage: "tasks.stage.checking",
                    }),
                ),
        });
    } catch (error) {
        if (signal.aborted) throw new TaskCancelledError();
        throw toComfyTaskError(comfy, error);
    }
}

/** Ошибка ComfyUI → понятный ключ для человека; сырая — в cause (errorData) */
export function toComfyTaskError(
    comfy: ComfyUiService,
    error: unknown,
): TaskError {
    if (error instanceof TaskError) return error;
    if (error instanceof ComfyUiUnavailableError) {
        return new TaskError("tasks.error.engineOffline", {
            cause: error,
            details: { url: comfy.baseUrl },
        });
    }
    if (error instanceof ComfyUiLostError) {
        return new TaskError("tasks.error.engineRestarted", { cause: error });
    }
    // ComfyUI отклонил задание (400): нет узла — своим текстом, прочее (нет файла модели,
    // неверное значение) — «отклонил», подробности ComfyUI — в errorData
    if (error instanceof ComfyUiError && error.status === 400) {
        const body = error.details?.body as
            | { error?: { type?: string } }
            | undefined;
        return new TaskError(
            body?.error?.type === "missing_node_type"
                ? "tasks.error.nodeMissing"
                : "tasks.error.workflowRejected",
            { cause: error },
        );
    }
    return new TaskError("tasks.error.failed", { cause: error });
}

/**
 * Загрузить фото набора в ComfyUI (копию для обучения, её нет — оригинал); имя для Load Image.
 * Фото удалено — null. ComfyUI не отвечает — те же попытки переподключения.
 * prefix — чтобы файлы разных задач не путались в папке input ComfyUI (перезаписываются).
 */
export async function uploadDatasetImage(
    deps: { prisma: PrismaService; image: ImageService; comfy: ComfyUiService },
    imageId: string,
    prefix: string,
    options: ComfyRunOptions,
): Promise<string | null> {
    const row = await deps.prisma.datasetImage.findUnique({
        where: { id: imageId },
        select: { originalId: true, trainId: true },
    });
    if (!row) return null;
    const file = await deps.image
        .readFile(row.trainId ?? row.originalId)
        .catch(() => null);
    if (!file) return null;
    const name = `${prefix}-${imageId}${extname(file.filename)}`;
    const upload = async () =>
        (await deps.comfy.uploadImage(file.buffer, name, options.signal)).name;
    // ComfyUI пропал — ждём его (бесконечно, проверяя сами) и загружаем снова
    for (;;) {
        try {
            return await upload();
        } catch (error) {
            if (!(error instanceof ComfyUiUnavailableError)) throw error;
            await deps.comfy.ensureOnline(options);
            // Ответил, но загрузка снова не прошла — небольшая пауза, без бешеного цикла
            await new Promise((r) => setTimeout(r, 2_000));
        }
    }
}
