import { Logger } from "@nestjs/common";
import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Prisma } from "@/generated/prisma";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { QUEUE } from "@/infrastructure/queue/queue.config";
import { isRedisConnectionError } from "@/infrastructure/queue/queue.utils";
import { TaskHandlerRegistry } from "@/modules/task/task-handler.registry";
import {
    TASK_CONCURRENCY,
    TASK_ERROR,
    TASK_HEARTBEAT_MS,
    TASK_PROGRESS_THROTTLE_MS,
} from "@/modules/task/task.config";
import { serializeTaskError } from "@/modules/task/task.error";
import { TaskEventsService } from "@/modules/task/task.events";
import {
    TaskCancelledError,
    TaskError,
    TaskJob,
    TaskProgressUpdate,
} from "@/modules/task/task.types";

/**
 * Выполняет задачи из очереди tasks. Сейчас — внутри процесса API, позже переедет
 * в отдельный worker (APP_ROLE=worker) без изменений: всё общение — через БД и Redis.
 *
 * maxStalledCount: 0 — если процесс умер посреди задачи, BullMQ не перезапускает её сам:
 * сторож пометит задачу «прервана», а повтор — осознанное действие пользователя.
 */
@Processor(QUEUE.TASKS, { concurrency: TASK_CONCURRENCY, maxStalledCount: 0 })
export class TaskRunner extends WorkerHost {
    private readonly logger = new Logger(TaskRunner.name);
    /** Выполняющиеся в этом процессе задачи — для мгновенной отмены */
    private readonly running = new Map<string, RunningTask>();

    constructor(
        private prisma: PrismaService,
        private registry: TaskHandlerRegistry,
        private events: TaskEventsService,
    ) {
        super();
    }

    /** Отмена задачи, если она выполняется в этом процессе (иначе её заметит пульс) */
    abortLocal(taskId: string): void {
        this.running.get(taskId)?.controller.abort();
    }

    /** «Убрать элемент пакета», если задача выполняется в этом процессе (иначе — через пульс) */
    skipLocal(taskId: string, index: number): void {
        this.running.get(taskId)?.skip(index);
    }

    /**
     * «Проверить сейчас»: внеочередная проверка того, чего ждёт задача (ComfyUI).
     * true/false — ответ проверки; null — задача сейчас ничего не ждёт или идёт не в этом процессе.
     */
    probeLocal(taskId: string): Promise<boolean | null> {
        return this.running.get(taskId)?.probe() ?? Promise.resolve(null);
    }

    async process(job: TaskJob): Promise<void> {
        const { taskId } = job.data;
        const task = await this.prisma.task.findUnique({
            where: { id: taskId },
        });
        // Пока ждала в очереди — отменили, удалили или сторож пометил прерванной
        if (!task || task.status !== "QUEUED") return;

        if (task.cancelRequested) {
            return this.finish(taskId, { status: "CANCELLED" });
        }

        const handler = this.registry.get(task.type);
        if (!handler) {
            return this.finish(taskId, {
                status: "FAILED",
                error: TASK_ERROR.UNKNOWN_TYPE,
                errorData: serializeTaskError(
                    new Error(`No handler for task type ${task.type}`),
                    { type: task.type },
                ),
            });
        }
        const parsed = handler.paramsSchema.safeParse(task.params);
        if (!parsed.success) {
            return this.finish(taskId, {
                status: "FAILED",
                error: TASK_ERROR.INVALID_PARAMS,
                errorData: serializeTaskError(parsed.error, {
                    issues: parsed.error.issues,
                    params: task.params,
                }),
            });
        }

        // Захват задачи: QUEUED → RUNNING атомарно (второй исполнитель не возьмёт)
        const now = new Date();
        const { count } = await this.prisma.task.updateMany({
            where: { id: taskId, status: "QUEUED" },
            data: {
                status: "RUNNING",
                startedAt: now,
                heartbeatAt: now,
                progress: 0,
                error: null,
                errorData: Prisma.DbNull,
                attempts: { increment: 1 },
            },
        });
        if (count === 0) return;
        this.events.publish(taskId);
        this.logger.log(`Task started [${task.type} ${taskId}]`);

        const controller = new AbortController();
        const local = new RunningTask(controller, task.skipItems);
        this.running.set(taskId, local);
        const reporter = this.progressReporter(taskId);

        // Пульс: «я жива» + проверка отмены, запрошенной из другого процесса
        const heartbeat = setInterval(() => {
            this.prisma.task
                .update({
                    where: { id: taskId },
                    data: { heartbeatAt: new Date() },
                    select: { cancelRequested: true, skipItems: true },
                })
                .then((t) => {
                    t.skipItems.forEach((i) => local.skip(i));
                    if (t.cancelRequested) controller.abort();
                    // Браузер видит пульс: пропал — значит, процесс умер (показываем «продолжу через…»)
                    this.events.publish(taskId);
                })
                .catch((e) =>
                    this.logger.warn(`Heartbeat failed [${taskId}]`, e),
                );
        }, TASK_HEARTBEAT_MS);

        try {
            const result = await handler.run({
                taskId,
                ownerId: task.ownerId,
                personaId: task.personaId,
                params: parsed.data,
                signal: controller.signal,
                progress: reporter.report,
                saveResult: (result) => this.saveResult(taskId, result),
                isSkipped: (index) => local.skipped.has(index),
                onSkip: (listener) => local.subscribe(listener),
                onProbe: (listener) => local.subscribeProbe(listener),
                previousResult: task.result ?? null,
                resumed: task.attempts > 0,
            });
            await reporter.flush();
            await this.finish(
                taskId,
                controller.signal.aborted
                    ? // Обработчик сам остановился по отмене и вернул, что успел
                      { status: "CANCELLED", result }
                    : { status: "SUCCEEDED", result, progress: 100 },
            );
        } catch (error) {
            await reporter.flush();
            if (
                controller.signal.aborted ||
                error instanceof TaskCancelledError
            ) {
                await this.finish(taskId, { status: "CANCELLED" });
            } else {
                this.logger.error(
                    `Task failed [${task.type} ${taskId}]`,
                    (error as Error).stack,
                );
                await this.finish(taskId, {
                    status: "FAILED",
                    error:
                        error instanceof TaskError
                            ? error.key
                            : TASK_ERROR.FAILED,
                    errorData: serializeTaskError(error, {
                        type: task.type,
                        ...reporter.snapshot(),
                    }),
                });
            }
        } finally {
            clearInterval(heartbeat);
            this.running.delete(taskId);
        }
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /**
     * Завершение. Пишем только если задача ещё в работе: если сторож успел пометить её
     * «прервана» (долгий сбой БД), не перетираем — исход неизвестен.
     */
    private async finish(
        taskId: string,
        data: {
            status: "SUCCEEDED" | "FAILED" | "CANCELLED";
            result?: object;
            progress?: number;
            error?: string;
            errorData?: Record<string, unknown>;
        },
    ): Promise<void> {
        await this.prisma.task.updateMany({
            where: { id: taskId, status: { in: ["QUEUED", "RUNNING"] } },
            data: {
                status: data.status,
                finishedAt: new Date(),
                heartbeatAt: null,
                ...(data.result && {
                    result: data.result,
                }),
                ...(data.progress !== undefined && { progress: data.progress }),
                ...(data.error && { error: data.error }),
                ...(data.errorData && {
                    errorData: data.errorData as Prisma.InputJsonObject,
                }),
            },
        });
        this.events.publish(taskId);
        this.logger.log(`Task ${data.status.toLowerCase()} [${taskId}]`);
    }

    /** Промежуточный результат — сразу в БД и в браузер */
    private async saveResult(taskId: string, result: object): Promise<void> {
        await this.prisma.task.updateMany({
            where: { id: taskId, status: "RUNNING" },
            data: { result },
        });
        this.events.publish(taskId);
    }

    /** Прогресс в БД — не чаще раза в TASK_PROGRESS_THROTTLE_MS; смена этапа — сразу */
    private progressReporter(taskId: string) {
        let pending: TaskProgressUpdate | null = null;
        let lastStage: string | undefined;
        let lastProgress = 0;
        let lastWrite = 0;
        let timer: NodeJS.Timeout | null = null;
        let writing: Promise<void> = Promise.resolve();

        const write = () => {
            if (timer) clearTimeout(timer);
            timer = null;
            const update = pending;
            pending = null;
            if (!update) return writing;
            lastWrite = Date.now();
            writing = writing
                .then(() =>
                    this.prisma.task.updateMany({
                        where: { id: taskId, status: "RUNNING" },
                        data: {
                            progress: Math.max(
                                0,
                                Math.min(100, Math.round(update.progress)),
                            ),
                            ...(update.stage !== undefined && {
                                stage: update.stage,
                                stageParams:
                                    update.stageParams ?? Prisma.DbNull,
                            }),
                        },
                    }),
                )
                .then(() => this.events.publish(taskId))
                .catch((e) =>
                    this.logger.warn(`Progress write failed [${taskId}]`, e),
                );
            return writing;
        };

        return {
            report: (update: TaskProgressUpdate) => {
                const stageChanged =
                    update.stage !== undefined && update.stage !== lastStage;
                if (update.stage !== undefined) lastStage = update.stage;
                lastProgress = update.progress;
                pending = { ...pending, ...update };
                if (
                    stageChanged ||
                    Date.now() - lastWrite >= TASK_PROGRESS_THROTTLE_MS
                ) {
                    void write();
                } else if (!timer) {
                    timer = setTimeout(
                        () => void write(),
                        TASK_PROGRESS_THROTTLE_MS,
                    );
                }
            },
            flush: () => write(),
            /** Этап и прогресс на текущий момент — для errorData при падении */
            snapshot: () => ({
                stage: lastStage ?? null,
                progress: Math.round(lastProgress),
            }),
        };
    }

    // ── Events ────────────────────────────────────────────────────────────────

    // Без слушателя error BullMQ может перестать обрабатывать задачи после ошибки.
    @OnWorkerEvent("error")
    onError(error: Error) {
        if (isRedisConnectionError(error)) return;
        this.logger.error("Worker error", error.stack);
    }
}

/** Выполняющаяся в этом процессе задача: отмена, «убранные» элементы пакета, «Проверить сейчас» */
class RunningTask {
    readonly skipped: Set<number>;
    private readonly listeners = new Set<(index: number) => void>();
    private readonly probes = new Set<() => Promise<boolean>>();

    constructor(
        readonly controller: AbortController,
        skipped: number[],
    ) {
        this.skipped = new Set(skipped);
    }

    skip(index: number): void {
        if (this.skipped.has(index)) return;
        this.skipped.add(index);
        this.listeners.forEach((l) => l(index));
    }

    subscribe(listener: (index: number) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Ответ хотя бы одной проверки «жив»; никто не ждёт — null */
    async probe(): Promise<boolean | null> {
        if (this.probes.size === 0) return null;
        const answers = await Promise.all(
            [...this.probes].map((p) => p().catch(() => false)),
        );
        return answers.some(Boolean);
    }

    subscribeProbe(listener: () => Promise<boolean>): () => void {
        this.probes.add(listener);
        return () => this.probes.delete(listener);
    }
}
