/**
 * Ошибка общения с AI-Toolkit. details — сырой ответ (текст сервера, адрес):
 * попадает в task.errorData целиком (serializeTaskError).
 */
export class AiToolkitError extends Error {
    constructor(
        message: string,
        public readonly details?: Record<string, unknown>,
        public readonly status?: number,
        options?: { cause?: unknown },
    ) {
        super(message, options);
        this.name = "AiToolkitError";
    }
}

/** AI-Toolkit не отвечает (не запущен, упал, нет сети) */
export class AiToolkitUnavailableError extends AiToolkitError {
    constructor(
        message: string,
        details?: Record<string, unknown>,
        options?: { cause?: unknown },
    ) {
        super(message, details, undefined, options);
        this.name = "AiToolkitUnavailableError";
    }
}
