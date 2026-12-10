export const TASK_TYPES = [
    "DEMO",
    "GENERATE_DATASET_IMAGES",
    "DESCRIBE_DATASET_IMAGES",
    "TRAIN_LORA",
] as const;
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

/**
 * Пульс задач — общие числа для сервера и фронта (фронт по ним считает «продолжу через N с»):
 * пульс раз в heartbeatMs; нет пульса staleMs — процесс умер; сторож проверяет раз в watchdogMs;
 * «Проверить сейчас» доступно, когда пульса нет дольше checkAfterMs (2 пропущенных пульса).
 */
export const TASK_TIMINGS = {
    heartbeatMs: 10_000,
    staleMs: 30_000,
    watchdogMs: 15_000,
    checkAfterMs: 20_000,
    /** Исполнитель без дела проверяет очередь не реже (новые задачи будят его сразу) */
    idlePollMs: 2_000,
} as const;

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

/**
 * Продолжаются с того же места: сами — после падения/перезапуска исполнителя,
 * и вручную — кнопкой «Продолжить» (та же задача, готовое не переделывается)
 */
export const RESUMABLE_TASK_TYPES: readonly TaskType[] = [
    "GENERATE_DATASET_IMAGES",
    "DESCRIBE_DATASET_IMAGES",
    "TRAIN_LORA",
];
/**
 * «Продолжить» вручную. Обучение — та же задача AI-Toolkit запускается снова и продолжает
 * с последнего сохранённого чекпоинта (компьютер выключался, AI-Toolkit долго не отвечал)
 */
export const MANUAL_RESUME_TASK_TYPES: readonly TaskType[] = [
    "GENERATE_DATASET_IMAGES",
    "DESCRIBE_DATASET_IMAGES",
    "TRAIN_LORA",
];
/** Статусы, из которых можно «Продолжить» */
export const RESUME_TASK_STATUSES: readonly TaskStatus[] = [
    "FAILED",
    "CANCELLED",
    "INTERRUPTED",
];

/**
 * Исполнители задач: есть ли кто-то, кто выполнит очередь. Нет — задачи «в очереди» ждут,
 * и интерфейс говорит это прямо, а не «продолжу…» без конца
 */
export interface TaskWorkersDto {
    /** Хотя бы один исполнитель жив (пульс свежее TASK_TIMINGS.staleMs) */
    online: boolean;
    /** Сколько живых */
    workers: number;
    /** Последний пульс любого исполнителя (даже мёртвого) — «последний раз был …» */
    lastSeenAt: string | null;
    /** id задач в очереди по порядку — место задачи в очереди */
    queue: string[];
}

/**
 * «Проверить сейчас», пока задача ждёт внешний сервис (ComfyUI):
 * true — отвечает, задача продолжает; false — пока нет; null — задача сейчас ничего не ждёт
 */
export interface TaskProbeDto {
    online: boolean | null;
}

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
    /** Убранные элементы пакета (крестик на плитке) */
    skipItems: number[];
    /** Последний пульс выполняющейся задачи — фронт видит, что процесс пропал */
    heartbeatAt: string | null;
    /** Можно «Продолжить» эту же задачу (тип и статус позволяют) */
    canResume: boolean;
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
