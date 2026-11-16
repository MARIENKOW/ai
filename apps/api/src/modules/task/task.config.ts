import { JobsOptions } from "bullmq";
import { TASK_TIMINGS } from "@myorg/shared/dto";

/** Пульс выполняющейся задачи: обновляем heartbeatAt и проверяем, не запросили ли отмену */
export const TASK_HEARTBEAT_MS = TASK_TIMINGS.heartbeatMs;

/** Пульса нет дольше этого — процесс, выполнявший задачу, умер: задача «прервана» / продолжается */
export const TASK_STALE_MS = TASK_TIMINGS.staleMs;

/** Как часто сторож ищет прерванные задачи */
export const TASK_WATCHDOG_INTERVAL_MS = TASK_TIMINGS.watchdogMs;

/** «Проверить сейчас»: пропущено 2 пульса — процесс точно не жив */
export const TASK_CHECK_AFTER_MS = TASK_TIMINGS.checkAfterMs;
/** Сколько раз продолжать задачу после падения процесса (resumable-обработчики), дальше — «прервана» */
export const TASK_MAX_RESUMES = 3;

/** Прогресс пишем в БД не чаще (этап и 100% — сразу) */
export const TASK_PROGRESS_THROTTLE_MS = 500;

/** Одна задача за раз: GPU одна */
export const TASK_CONCURRENCY = 1;

export const TASK_JOB_NAME = "run";

/**
 * Автоповторов BullMQ нет: повтор — осознанное действие «Повторить» (новая задача).
 * Источник правды — таблица tasks, поэтому в Redis задачи долго не держим.
 */
export const TASK_JOB_OPTIONS: JobsOptions = {
    attempts: 1,
    removeOnComplete: { age: 60 * 60, count: 1_000 },
    removeOnFail: { age: 24 * 60 * 60 },
};

/** Ключи переводов ошибок задачи (shared i18n: tasks.error.*) */
export const TASK_ERROR = {
    INTERRUPTED: "tasks.error.interrupted",
    UNKNOWN_TYPE: "tasks.error.unknownType",
    INVALID_PARAMS: "tasks.error.invalidParams",
    QUEUE_UNAVAILABLE: "tasks.error.queueUnavailable",
    FAILED: "tasks.error.failed",
} as const;

export const TASK_LIST_MAX_LIMIT = 100;

// ── Живые обновления (Redis pub/sub + SSE) ───────────────────────────

/** Канал Redis с событиями «задача изменилась» (между процессами API и worker) */
export const TASK_EVENTS_CHANNEL = "tasks:events";

/** Пинг в SSE-потоке: держит соединение через прокси (nginx рвёт тихие соединения) */
export const TASK_SSE_PING_MS = 25_000;

/**
 * Поток закрывается через это время — браузер (EventSource) сам переподключится
 * и заново пройдёт авторизацию (свежий токен, актуальные права).
 */
export const TASK_SSE_MAX_LIFETIME_MS = 15 * 60_000;

/** Через сколько браузер переподключается после обрыва */
export const TASK_SSE_RETRY_MS = 3_000;
