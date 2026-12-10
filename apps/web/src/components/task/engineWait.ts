import { TaskDto } from "@myorg/shared/dto";
import { MessageKeyType } from "@myorg/shared/i18n";

/** ComfyUI не отвечает — ждём бесконечно, проверяя сами: с какого момента, номер и время следующей проверки (мс) */
export interface EngineWait {
    since: number;
    attempt: number;
    nextAt: number;
}

/** Задача ждёт ComfyUI (этап engineWaiting) — с какого момента и когда следующая проверка, иначе null */
export function parseEngineWait(
    task: Pick<TaskDto, "status" | "stage" | "stageParams">,
): EngineWait | null {
    if (task.status !== "RUNNING" || task.stage !== "tasks.stage.engineWaiting")
        return null;
    const nextAt = Number(task.stageParams?.nextAt);
    if (!nextAt) return null;
    return {
        since: Number(task.stageParams?.since) || nextAt,
        attempt: Number(task.stageParams?.attempt) || 1,
        nextAt,
    };
}

/** «с 19:12 · проверка через 25 с» — сколько ждём и до следующей автопроверки */
export function engineWaitText(
    t: (
        key: MessageKeyType,
        values?: Record<string, string | number>,
    ) => string,
    wait: EngineWait,
    now: number,
): string {
    const seconds =
        now > 0 ? Math.max(0, Math.ceil((wait.nextAt - now) / 1000)) : 0;
    const time = new Date(wait.since).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
    });
    return seconds > 0
        ? t("pages.admin.personas.photos.generate.trigger.waitingHint", {
              time,
              seconds,
          })
        : t("pages.admin.personas.photos.generate.trigger.waitingNow", {
              time,
          });
}
