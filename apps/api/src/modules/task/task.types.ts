import { Job } from "bullmq";
import { z } from "zod";
import { TaskType } from "@myorg/shared/dto";

export interface TaskJobData {
    taskId: string;
}

export type TaskJob = Job<TaskJobData, void>;

export interface TaskProgressUpdate {
    /** 0–100 */
    progress: number;
    /** Ключ перевода этапа (tasks.stage.*) */
    stage?: string;
    stageParams?: Record<string, string | number>;
}

/** Что получает обработчик задачи */
export interface TaskContext<P> {
    taskId: string;
    ownerId: string;
    personaId: string | null;
    params: P;
    /** Отмена: обработчик должен остановиться как можно скорее (и вернуть, что успел) */
    signal: AbortSignal;
    /** Сообщить прогресс; в БД пишется с частотой не чаще TASK_PROGRESS_THROTTLE_MS */
    progress: (update: TaskProgressUpdate) => void;
}

/**
 * Обработчик одного типа задач. Добавить тип = файл в handlers/ + строка в task.module.ts.
 * run возвращает результат (JSON) — он сохраняется в task.result.
 */
export interface TaskHandler<P = unknown, R extends object = object> {
    type: TaskType;
    /** Схема параметров: проверяется при создании и перед запуском */
    paramsSchema: z.ZodType<P>;
    run(ctx: TaskContext<P>): Promise<R>;
}

/** Бросает обработчик (или помощник), когда увидел отмену */
export class TaskCancelledError extends Error {
    constructor() {
        super("Task cancelled");
    }
}

/** Ошибка с ключом перевода — показывается пользователю как есть */
export class TaskError extends Error {
    constructor(public readonly key: string) {
        super(key);
    }
}

/** Пауза, которую прерывает отмена */
export const sleep = (ms: number, signal: AbortSignal): Promise<void> =>
    new Promise((resolve, reject) => {
        if (signal.aborted) return reject(new TaskCancelledError());
        const timer = setTimeout(resolve, ms);
        signal.addEventListener(
            "abort",
            () => {
                clearTimeout(timer);
                reject(new TaskCancelledError());
            },
            { once: true },
        );
    });
