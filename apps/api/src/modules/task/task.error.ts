import { TaskError } from "@/modules/task/task.types";

/** Сколько символов стека храним — чтобы не раздувать БД */
const STACK_MAX = 8_000;
/** Глубина цепочки cause (ошибка, вызванная другой ошибкой) */
const CAUSE_DEPTH = 3;

/** Что известно о задаче в момент падения */
export interface TaskErrorContext {
    stage?: string | null;
    progress?: number;
    [key: string]: unknown;
}

const toJsonSafe = (value: unknown): unknown => {
    try {
        return JSON.parse(JSON.stringify(value)) as unknown;
    } catch {
        return String(value);
    }
};

const serializeOne = (err: unknown, depth: number): Record<string, unknown> => {
    if (!(err instanceof Error)) return { value: toJsonSafe(err) };
    const e = err as Error & {
        code?: unknown;
        status?: unknown;
        cause?: unknown;
        /** Подробности от внешней системы (например, ответ ComfyUI с ошибками нод) */
        details?: unknown;
    };
    return {
        name: e.name,
        message: e.message,
        ...(e instanceof TaskError && { key: e.key }),
        ...(e.code !== undefined && { code: toJsonSafe(e.code) }),
        ...(e.status !== undefined && { status: toJsonSafe(e.status) }),
        ...(e.details !== undefined && { details: toJsonSafe(e.details) }),
        ...(e.stack && { stack: e.stack.slice(0, STACK_MAX) }),
        ...(e.cause !== undefined &&
            depth < CAUSE_DEPTH && { cause: serializeOne(e.cause, depth + 1) }),
    };
};

/**
 * «Сырая» ошибка задачи для просмотра (task.errorData) — по образцу serializeError из spam.
 * Сохраняется при любом падении средних и тяжёлых задач; видит только SUPERADMIN.
 */
export const serializeTaskError = (
    err: unknown,
    context: TaskErrorContext = {},
): Record<string, unknown> => ({
    ...serializeOne(err, 0),
    ...(toJsonSafe(context) as Record<string, unknown>),
    at: new Date().toISOString(),
});
