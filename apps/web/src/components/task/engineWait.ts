import { TaskDto } from "@myorg/shared/dto";
import { MessageKeyType } from "@myorg/shared/i18n";

/** ComfyUI не отвечает — идут попытки переподключения: номер следующей и когда (мс) */
export interface EngineWait {
    attempt: number;
    attempts: number;
    nextAt: number;
}

/** Задача ждёт ComfyUI (этап engineWaiting) — номер попытки и время следующей, иначе null */
export function parseEngineWait(
    task: Pick<TaskDto, "status" | "stage" | "stageParams">,
): EngineWait | null {
    if (task.status !== "RUNNING" || task.stage !== "tasks.stage.engineWaiting")
        return null;
    const nextAt = Number(task.stageParams?.nextAt);
    if (!nextAt) return null;
    return {
        attempt: Number(task.stageParams?.attempt) || 1,
        attempts: Number(task.stageParams?.attempts) || 1,
        nextAt,
    };
}

/** «попытка N из M через K с» — до следующей попытки переподключения к ComfyUI */
export function engineWaitText(
    t: (key: MessageKeyType, values?: Record<string, number>) => string,
    wait: EngineWait,
    now: number,
): string {
    const seconds =
        now > 0 ? Math.max(0, Math.ceil((wait.nextAt - now) / 1000)) : 0;
    const values = { attempt: wait.attempt, attempts: wait.attempts };
    return seconds > 0
        ? t("pages.admin.personas.photos.generate.trigger.waitingHint", {
              ...values,
              seconds,
          })
        : t("pages.admin.personas.photos.generate.trigger.waitingNow", values);
}
