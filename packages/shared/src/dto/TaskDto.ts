export const TASK_TYPES = ["DEMO"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = [
    "QUEUED",
    "RUNNING",
    "SUCCEEDED",
    "FAILED",
    "CANCELLED",
    "INTERRUPTED",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Задача ещё не закончилась (в очереди или выполняется) */
export const ACTIVE_TASK_STATUSES: readonly TaskStatus[] = [
    "QUEUED",
    "RUNNING",
];
/** Можно запустить заново */
export const RETRYABLE_TASK_STATUSES: readonly TaskStatus[] = [
    "FAILED",
    "CANCELLED",
    "INTERRUPTED",
];

export interface TaskDto {
    id: string;
    type: TaskType;
    status: TaskStatus;
    /** 0–100 */
    progress: number;
    /** Этап — ключ перевода (tasks.stage.*) и его параметры */
    stage: string | null;
    stageParams: Record<string, string | number> | null;
    /** Ошибка — ключ перевода (tasks.error.*) или текст */
    error: string | null;
    /** «Сырая» ошибка для разбора (name, message, stack, этап…) — только для SUPERADMIN */
    errorData: Record<string, unknown> | null;
    attempts: number;
    cancelRequested: boolean;
    persona: { id: string; name: string } | null;
    /** Только для SUPERADMIN */
    owner: { id: string; email: string } | null;
    params: Record<string, unknown>;
    result: Record<string, unknown> | null;
    retryOfId: string | null;
    createdAt: string;
    startedAt: string | null;
    finishedAt: string | null;
}
