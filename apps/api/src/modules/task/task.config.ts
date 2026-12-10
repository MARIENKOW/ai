import { TASK_TIMINGS } from "@myorg/shared/dto";

/** Пульс выполняющейся задачи: обновляем heartbeatAt и проверяем, не запросили ли отмену */
export const TASK_HEARTBEAT_MS = TASK_TIMINGS.heartbeatMs;

/** Пульса нет дольше этого — аренда истекла: исполнитель умер, задачу забирает следующий */
export const TASK_STALE_MS = TASK_TIMINGS.staleMs;

/** Исполнитель без дела заглядывает в очередь не реже (новые задачи будят его сразу) */
export const TASK_IDLE_POLL_MS = TASK_TIMINGS.idlePollMs;

/**
 * Сколько раз подряд задачу можно забрать после падения исполнителя. Больше — она, похоже,
 * сама роняет процесс: «прервана» с понятной ошибкой и «Продолжить» (счётчик сбросится)
 */
export const TASK_MAX_RESUMES = 3;

/** Записи об исполнителях без пульса дольше этого — удаляем (только для «последний раз был») */
export const TASK_WORKER_FORGET_MS = 24 * 60 * 60_000;

/** «Проверить сейчас» (ComfyUI): сколько ждём ответа исполнителя, который держит задачу */
export const TASK_PROBE_TIMEOUT_MS = 15_000;

/** Прогресс пишем в БД не чаще (этап и 100% — сразу) */
export const TASK_PROGRESS_THROTTLE_MS = 500;

/** Одна задача за раз: GPU одна */
export const TASK_CONCURRENCY = 1;

/** Ключи переводов ошибок задачи (shared i18n: tasks.error.*) */
export const TASK_ERROR = {
    INTERRUPTED: "tasks.error.interrupted",
    CRASH_LOOP: "tasks.error.crashLoop",
    NOT_RESUMABLE: "tasks.error.notResumable",
    UNKNOWN_TYPE: "tasks.error.unknownType",
    INVALID_PARAMS: "tasks.error.invalidParams",
    QUEUE_UNAVAILABLE: "tasks.error.queueUnavailable",
    FAILED: "tasks.error.failed",
} as const;

export const TASK_LIST_MAX_LIMIT = 100;

// ── Живые обновления (Redis pub/sub + SSE) ───────────────────────────

/** Канал Redis с событиями «задача изменилась» (между процессами API и worker) */
export const TASK_EVENTS_CHANNEL = "tasks:events";

/**
 * Сигналы исполнителю: «в очереди новое» (разбудить), «отмена», «убрать элемент»,
 * «проверить ComfyUI». Потеря сигнала ничего не ломает: очередь и флаги — в БД,
 * исполнитель всё равно увидит их на ближайшем опросе / пульсе
 */
export const TASK_SIGNALS_CHANNEL = "tasks:signals";

/** Пинг в SSE-потоке: держит соединение через прокси (nginx рвёт тихие соединения) */
export const TASK_SSE_PING_MS = 25_000;

/**
 * Поток закрывается через это время — браузер (EventSource) сам переподключится
 * и заново пройдёт авторизацию (свежий токен, актуальные права).
 */
export const TASK_SSE_MAX_LIFETIME_MS = 15 * 60_000;

/** Через сколько браузер переподключается после обрыва */
export const TASK_SSE_RETRY_MS = 3_000;
