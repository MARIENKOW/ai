/**
 * Ошибка общения с ComfyUI. details — сырой ответ (ошибки нод, текст сервера):
 * попадает в task.errorData целиком (serializeTaskError).
 */
export class ComfyUiError extends Error {
    constructor(
        message: string,
        public readonly details?: Record<string, unknown>,
        public readonly status?: number,
        options?: { cause?: unknown },
    ) {
        super(message, options);
        this.name = "ComfyUiError";
    }
}

/** ComfyUI не отвечает (закрыт, упал, нет сети) — дольше, чем допустимо */
export class ComfyUiUnavailableError extends ComfyUiError {
    constructor(
        message: string,
        details?: Record<string, unknown>,
        options?: { cause?: unknown },
    ) {
        super(message, details, undefined, options);
        this.name = "ComfyUiUnavailableError";
    }
}

/**
 * Задание пропало: ComfyUI отвечает, но его нет ни в очереди, ни в истории —
 * значит, ComfyUI перезапускали посреди работы (очередь у него в памяти)
 */
export class ComfyUiLostError extends ComfyUiError {
    constructor(details?: Record<string, unknown>) {
        super("ComfyUI lost the prompt (restarted while running)", details);
        this.name = "ComfyUiLostError";
    }
}

/** ComfyUI сам прервал выполнение (кнопка в его интерфейсе или наша отмена) */
export class ComfyUiInterruptedError extends ComfyUiError {
    constructor(details?: Record<string, unknown>) {
        super("ComfyUI execution interrupted", details);
        this.name = "ComfyUiInterruptedError";
    }
}
