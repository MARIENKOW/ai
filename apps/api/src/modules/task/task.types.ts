import { z } from "zod";
import { TaskType } from "@myorg/shared/dto";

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
    /**
     * Промежуточный результат (например, id уже готовых фото) — пишется сразу и рассылается
     * в браузер. Остаётся в задаче, даже если дальше она упадёт или её отменят.
     */
    saveResult: (result: object) => Promise<void>;
    /** Элемент пакета убран пользователем (крестик на плитке) */
    isSkipped: (index: number) => boolean;
    /** Подписка на «убрать элемент» — чтобы прервать уже идущий; возвращает отписку */
    onSkip: (listener: (index: number) => void) => () => void;
    /**
     * «Проверить сейчас» из браузера (задача ждёт внешний сервис, например ComfyUI).
     * Слушатель проверяет и отвечает «жив/нет»; возвращает отписку.
     */
    onProbe: (listener: () => Promise<boolean>) => () => void;
    /** Результат прошлого запуска этой же задачи (продолжение после перезапуска API), иначе null */
    previousResult: unknown;
    /** Задачу продолжают после падения процесса или кнопкой «Продолжить» (не первый запуск) */
    resumed: boolean;
    /**
     * Задача всё ещё за этим исполнителем? Вызывать перед записью вне таблицы задач (фото в набор,
     * подписи, итог обучения): аренду забрал другой — TaskLostError, ничего не пишем, не дублируем
     */
    ensureOwned: () => Promise<void>;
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
    /**
     * Можно продолжить после падения процесса: следующий исполнитель заберёт задачу с истёкшей
     * арендой, обработчик продолжит с previousResult. Нет — «прервана» и «Повторить».
     * Должно совпадать с RESUMABLE_TASK_TYPES (shared) — проверяется при старте.
     */
    resumable?: boolean;
    /**
     * Можно ли запускать прямо сейчас (например, ComfyUI отвечает) — проверяется при создании
     * и при «Повторить», чтобы не плодить задачи, которые заведомо упадут. Нельзя — TaskError(ключ).
     */
    assertCanStart?(params: P): Promise<void>;
    /**
     * Параметры для «Повторить»: например, доделать только недостающее. null — повторять нечего.
     * Нет метода — повтор с теми же параметрами.
     */
    retryParams?(params: P, result: unknown, skipItems: number[]): P | null;
}

/**
 * Аренду задачи забрал другой исполнитель (этот долго не подавал пульс). Обработчик должен
 * просто выйти: без отмены в ComfyUI / AI-Toolkit и без записей — задачу ведёт новый владелец
 */
export class TaskLostError extends Error {
    constructor(taskId: string) {
        super(`Task ${taskId} is now owned by another worker`);
    }
}

/** Бросает обработчик (или помощник), когда увидел отмену */
export class TaskCancelledError extends Error {
    constructor() {
        super("Task cancelled");
    }
}

/**
 * Ошибка с ключом перевода — показывается пользователю как есть.
 * cause/details попадают в errorData (сырая ошибка для разбора).
 */
export class TaskError extends Error {
    readonly details?: Record<string, unknown>;

    constructor(
        public readonly key: string,
        options?: { cause?: unknown; details?: Record<string, unknown> },
    ) {
        super(key, { cause: options?.cause });
        this.details = options?.details;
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
