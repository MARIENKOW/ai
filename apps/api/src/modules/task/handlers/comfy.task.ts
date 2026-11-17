import { extname } from "node:path";
import {
    ComfyUiLostError,
    ComfyUiUnavailableError,
} from "@/infrastructure/comfyui/comfyui.error";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import {
    ComfyConnection,
    ComfyRunOptions,
} from "@/infrastructure/comfyui/comfyui.types";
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
                  attempts: connection.attempts,
                  nextAt: connection.nextAt,
              },
          }
        : { progress, ...back };

/** «Не плодить»: ComfyUI закрыт — задачу не создаём (assertCanStart обработчика) */
export async function assertComfyOnline(comfy: ComfyUiService): Promise<void> {
    if (!(await comfy.isOnline())) {
        throw new TaskError("tasks.error.engineOfflineStart", {
            details: { url: comfy.baseUrl },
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
    try {
        return await upload();
    } catch (error) {
        if (!(error instanceof ComfyUiUnavailableError)) throw error;
        await deps.comfy.ensureOnline(options);
        return upload();
    }
}
