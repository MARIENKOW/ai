import {
    ComfyUiLostError,
    ComfyUiUnavailableError,
} from "@/infrastructure/comfyui/comfyui.error";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import { ComfyConnection } from "@/infrastructure/comfyui/comfyui.types";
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
