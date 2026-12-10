import { hostname } from "node:os";
import { randomUUID } from "node:crypto";
import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnApplicationShutdown,
} from "@nestjs/common";
import { Prisma } from "@/generated/prisma";
import { env } from "@/config";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { TaskHandlerRegistry } from "@/modules/task/task-handler.registry";
import {
    TASK_CONCURRENCY,
    TASK_ERROR,
    TASK_HEARTBEAT_MS,
    TASK_IDLE_POLL_MS,
    TASK_MAX_RESUMES,
    TASK_PROGRESS_THROTTLE_MS,
    TASK_STALE_MS,
    TASK_WORKER_FORGET_MS,
} from "@/modules/task/task.config";
import { serializeTaskError } from "@/modules/task/task.error";
import { TaskEventsService, TaskSignal } from "@/modules/task/task.events";
import {
    TaskCancelledError,
    TaskError,
    TaskLostError,
    TaskProgressUpdate,
} from "@/modules/task/task.types";

/** Задача, которую исполнитель только что забрал из очереди */
interface ClaimedTask {
    id: string;
    /** Забрана у умершего исполнителя (была RUNNING с истёкшей арендой), а не из очереди */
    takeover: boolean;
}

/**
 * Исполнитель задач. Очередь — сама таблица tasks (единственный источник правды):
 *
 * - задачу забирает один атомарный запрос с FOR UPDATE SKIP LOCKED: «в очереди» или
 *   «выполняется», но без пульса дольше TASK_STALE_MS (аренда истекла — исполнитель умер);
 * - пока работает — раз в TASK_HEARTBEAT_MS продлевает аренду (heartbeatAt);
 * - все записи идут с условием workerId = этот исполнитель: если аренду забрал другой,
 *   старый ничего не испортит (TaskLostError у обработчика);
 * - при остановке процесса (перезапуск, деплой) сразу отдаёт задачи обратно в очередь —
 *   следующий исполнитель продолжит их за секунды, не дожидаясь истечения аренды;
 * - Redis — только сигналы (разбудить, отмена, «проверить сейчас»); потеря сигнала не страшна.
 *
 * Работает в процессе с APP_ROLE = all (dev) или worker (отдельный контейнер).
 */
@Injectable()
export class TaskRunner
    implements OnApplicationBootstrap, OnApplicationShutdown
{
    private readonly logger = new Logger(TaskRunner.name);
    /** Уникален на каждый запуск процесса: после перезапуска — новый владелец */
    readonly workerId = `${hostname()}:${process.pid}:${randomUUID().slice(0, 8)}`;
    /** Выполняющиеся в этом процессе задачи — для мгновенной отмены и «проверить сейчас» */
    private readonly running = new Map<string, RunningTask>();
    private enabled = false;
    private stopping = false;
    private wake: (() => void) | null = null;
    private loop: Promise<void> | null = null;
    private workerBeat: NodeJS.Timeout | null = null;
    private unsubscribe: (() => void) | null = null;

    constructor(
        private prisma: PrismaService,
        private registry: TaskHandlerRegistry,
        private events: TaskEventsService,
    ) {}

    // ── Жизненный цикл ────────────────────────────────────────────────────────

    async onApplicationBootstrap() {
        if (env.APP_ROLE === "api") return;
        this.enabled = true;
        this.unsubscribe = this.events.onSignal((s) => this.onSignal(s));

        await this.beatWorker().catch((e) =>
            this.logger.warn("Worker registration failed", e),
        );
        this.workerBeat = setInterval(() => {
            this.beatWorker().catch((e) =>
                this.logger.warn("Worker heartbeat failed", e),
            );
        }, TASK_HEARTBEAT_MS);

        this.loop = this.run();
        this.logger.log(`Task worker started [${this.workerId}]`);
    }

    /**
     * Остановка процесса: задачи — сразу обратно в очередь (продолжаемые) или «прервана»
     * (прочие). Обработчики не прерываем: отмена ушла бы в ComfyUI / AI-Toolkit, а задание
     * должно жить дальше — новый исполнитель его заберёт по сохранённому id
     */
    async onApplicationShutdown() {
        if (!this.enabled) return;
        this.stopping = true;
        this.wake?.();
        if (this.workerBeat) clearInterval(this.workerBeat);
        this.unsubscribe?.();

        for (const [taskId, local] of this.running) {
            local.release();
            const resumable = this.registry.get(local.type)?.resumable;
            const { count } = await this.prisma.task
                .updateMany({
                    where: {
                        id: taskId,
                        status: "RUNNING",
                        workerId: this.workerId,
                    },
                    data: resumable
                        ? {
                              status: "QUEUED",
                              stage: "tasks.stage.resuming",
                              stageParams: Prisma.DbNull,
                              workerId: null,
                              heartbeatAt: null,
                          }
                        : {
                              status: "INTERRUPTED",
                              error: TASK_ERROR.INTERRUPTED,
                              errorData: {
                                  reason: "Worker stopped (restart or deploy) while the task was running",
                                  workerId: this.workerId,
                                  at: new Date().toISOString(),
                              },
                              finishedAt: new Date(),
                              workerId: null,
                              heartbeatAt: null,
                          },
                })
                .catch((e: Error) => {
                    this.logger.warn(`Release failed [${taskId}]`, e);
                    return { count: 0 };
                });
            if (count > 0) {
                this.events.publish(taskId);
                this.logger.log(
                    `Task released on shutdown [${taskId}] → ${resumable ? "queue" : "interrupted"}`,
                );
            }
        }
        // Другие исполнители — сразу за дело
        this.events.signal({ kind: "wake" });
        await this.prisma.taskWorker
            .delete({ where: { id: this.workerId } })
            .catch(() => undefined);
    }

    // ── Для TaskService (тот же процесс) ──────────────────────────────────────

    /** «Проверить сейчас» (ComfyUI) у задачи этого процесса; не здесь — null */
    probeLocal(taskId: string): Promise<boolean | null> {
        return this.running.get(taskId)?.probe() ?? Promise.resolve(null);
    }

    // ── Цикл ──────────────────────────────────────────────────────────────────

    private async run(): Promise<void> {
        while (!this.stopping) {
            let claimed: ClaimedTask | null = null;
            if (this.running.size < TASK_CONCURRENCY) {
                claimed = await this.claim().catch((e: Error) => {
                    this.logger.warn(`Claim failed: ${e.message}`);
                    return null;
                });
            }
            if (claimed) {
                await this.process(claimed).catch((e: Error) =>
                    this.logger.error(
                        `Task processing crashed [${claimed.id}]`,
                        e.stack,
                    ),
                );
                continue;
            }
            await this.idle();
        }
    }

    /** Ждать: сигнал «в очереди новое» или опрос по таймеру (сигнал мог потеряться) */
    private idle(): Promise<void> {
        return new Promise((resolve) => {
            const done = () => {
                clearTimeout(timer);
                if (this.wake === done) this.wake = null;
                resolve();
            };
            const timer = setTimeout(done, TASK_IDLE_POLL_MS);
            this.wake = done;
        });
    }

    /**
     * Забрать следующую задачу: сперва брошенные (RUNNING с истёкшей арендой — их уже начинали),
     * потом очередь по порядку. SKIP LOCKED — два исполнителя никогда не возьмут одну задачу
     */
    private async claim(): Promise<ClaimedTask | null> {
        // Время — в SQL и в UTC: Prisma хранит DateTime в UTC (timestamp без зоны)
        const staleSecs = TASK_STALE_MS / 1000;
        const rows = await this.prisma.$queryRaw<
            { id: string; prev: string }[]
        >`
            WITH next AS (
                SELECT id, status AS prev
                FROM tasks
                WHERE status = 'QUEUED'
                   OR (status = 'RUNNING'
                       AND ("heartbeatAt" IS NULL
                            OR "heartbeatAt" < (now() AT TIME ZONE 'UTC')
                                - make_interval(secs => ${staleSecs}::double precision)))
                ORDER BY (status = 'RUNNING') DESC, "createdAt" ASC
                LIMIT 1
                FOR UPDATE SKIP LOCKED
            )
            UPDATE tasks t
            SET status = 'RUNNING',
                "workerId" = ${this.workerId},
                "heartbeatAt" = now() AT TIME ZONE 'UTC',
                "startedAt" = COALESCE(t."startedAt", now() AT TIME ZONE 'UTC'),
                attempts = t.attempts + 1,
                "updatedAt" = now() AT TIME ZONE 'UTC'
            FROM next
            WHERE t.id = next.id
            RETURNING t.id, next.prev
        `;
        const row = rows[0];
        return row ? { id: row.id, takeover: row.prev === "RUNNING" } : null;
    }

    // ── Выполнение ────────────────────────────────────────────────────────────

    private async process({
        id: taskId,
        takeover,
    }: ClaimedTask): Promise<void> {
        const task = await this.prisma.task.findUnique({
            where: { id: taskId },
        });
        if (!task || task.workerId !== this.workerId) return;
        const handler = this.registry.get(task.type);

        if (takeover) {
            this.logger.warn(
                `Task taken over after worker loss [${task.type} ${taskId}], attempt ${task.attempts}`,
            );
            // Непродолжаемую — «прервана»: исход неизвестен, повтор — решение человека
            if (!handler?.resumable) {
                return this.finish(taskId, {
                    status: "INTERRUPTED",
                    error: TASK_ERROR.INTERRUPTED,
                    errorData: {
                        reason: "Lease expired: the worker running the task stopped (restart or crash)",
                        lastHeartbeatAt: null,
                        staleAfterMs: TASK_STALE_MS,
                        stage: task.stage,
                        progress: task.progress,
                        at: new Date().toISOString(),
                    },
                });
            }
            // Задача раз за разом роняет исполнителя — не крутим вечно
            if (task.attempts > TASK_MAX_RESUMES + 1) {
                return this.finish(taskId, {
                    status: "INTERRUPTED",
                    error: TASK_ERROR.CRASH_LOOP,
                    errorData: {
                        reason: "The task lost its worker too many times in a row",
                        attempts: task.attempts,
                        maxResumes: TASK_MAX_RESUMES,
                        stage: task.stage,
                        progress: task.progress,
                        at: new Date().toISOString(),
                    },
                });
            }
        }

        // Отменили, пока ждала в очереди (и не начинали) — сразу «отменена»
        if (task.cancelRequested && task.attempts <= 1) {
            return this.finish(taskId, { status: "CANCELLED" });
        }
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

        this.events.publish(taskId);
        this.logger.log(
            `Task started [${task.type} ${taskId}] attempt ${task.attempts}`,
        );

        const controller = new AbortController();
        const local = new RunningTask(task.type, controller, task.skipItems);
        this.running.set(taskId, local);
        // Отменили, пока исполнитель был мёртв: обработчик сам приберёт за собой (ComfyUI, AI-Toolkit)
        if (task.cancelRequested) controller.abort();
        const reporter = this.progressReporter(taskId, local);

        // Пульс: продлить аренду + забрать отмену и «убранные» элементы (если сигнал потерялся)
        const heartbeat = setInterval(() => {
            if (local.released) return;
            this.prisma.task
                .updateManyAndReturn({
                    where: this.owned(taskId),
                    data: { heartbeatAt: new Date() },
                    select: { cancelRequested: true, skipItems: true },
                })
                .then(([t]) => {
                    if (!t) {
                        // Аренду забрал другой (этот долго молчал) — дальше ничего не пишем
                        if (!local.released) {
                            this.logger.warn(
                                `Lease lost [${taskId}] — another worker owns the task now`,
                            );
                        }
                        local.release();
                        return;
                    }
                    t.skipItems.forEach((i) => local.skip(i));
                    if (t.cancelRequested) controller.abort();
                    // Браузер видит пульс: пропал — значит, исполнитель умер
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
                saveResult: (result) => this.saveResult(taskId, local, result),
                isSkipped: (index) => local.skipped.has(index),
                onSkip: (listener) => local.subscribe(listener),
                onProbe: (listener) => local.subscribeProbe(listener),
                previousResult: task.result ?? null,
                resumed: task.attempts > 1,
                ensureOwned: () => this.ensureOwned(taskId, local),
            });
            await reporter.flush();
            if (local.released) return;
            await this.finish(
                taskId,
                controller.signal.aborted
                    ? // Обработчик сам остановился по отмене и вернул, что успел
                      { status: "CANCELLED", result }
                    : { status: "SUCCEEDED", result, progress: 100 },
            );
        } catch (error) {
            await reporter.flush();
            // Задачу ведёт другой исполнитель (или этот процесс останавливается) — молча выходим
            if (local.released || error instanceof TaskLostError) return;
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
                        attempt: task.attempts,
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

    /** Условие «задача всё ещё за этим исполнителем» — у каждой записи */
    private owned(taskId: string): Prisma.TaskWhereInput {
        return { id: taskId, status: "RUNNING", workerId: this.workerId };
    }

    private async ensureOwned(taskId: string, local: RunningTask) {
        if (local.released) throw new TaskLostError(taskId);
        const count = await this.prisma.task.count({
            where: this.owned(taskId),
        });
        if (count === 0) {
            local.release();
            throw new TaskLostError(taskId);
        }
    }

    /** Завершение — только если задача всё ещё наша (иначе её ведёт другой исполнитель) */
    private async finish(
        taskId: string,
        data: {
            status: "SUCCEEDED" | "FAILED" | "CANCELLED" | "INTERRUPTED";
            result?: object;
            progress?: number;
            error?: string;
            errorData?: Record<string, unknown>;
        },
    ): Promise<void> {
        const { count } = await this.prisma.task.updateMany({
            where: this.owned(taskId),
            data: {
                status: data.status,
                finishedAt: new Date(),
                workerId: null,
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
        if (count === 0) {
            this.logger.warn(
                `Finish skipped [${taskId}] — the task is no longer owned by this worker`,
            );
            return;
        }
        this.events.publish(taskId);
        this.logger.log(`Task ${data.status.toLowerCase()} [${taskId}]`);
    }

    /** Промежуточный результат — сразу в БД и в браузер */
    private async saveResult(
        taskId: string,
        local: RunningTask,
        result: object,
    ): Promise<void> {
        if (local.released) return;
        await this.prisma.task.updateMany({
            where: this.owned(taskId),
            data: { result },
        });
        this.events.publish(taskId);
    }

    /** Пульс исполнителя (не задачи): сайт видит, что есть кому выполнять очередь */
    private async beatWorker(): Promise<void> {
        const now = new Date();
        await this.prisma.taskWorker.upsert({
            where: { id: this.workerId },
            create: {
                id: this.workerId,
                host: hostname(),
                pid: process.pid,
                startedAt: now,
                heartbeatAt: now,
            },
            update: { heartbeatAt: now },
        });
        // Старые записи (давно умершие процессы) — убираем
        await this.prisma.taskWorker.deleteMany({
            where: {
                heartbeatAt: {
                    lt: new Date(Date.now() - TASK_WORKER_FORGET_MS),
                },
            },
        });
    }

    private onSignal(signal: TaskSignal): void {
        switch (signal.kind) {
            case "wake":
                this.wake?.();
                return;
            case "cancel":
                this.running.get(signal.taskId)?.controller.abort();
                return;
            case "skip":
                this.running.get(signal.taskId)?.skip(signal.index);
                return;
            case "probe": {
                const local = this.running.get(signal.taskId);
                if (!local) return; // задача не здесь — ответит тот, у кого она
                void local
                    .probe()
                    .catch(() => false)
                    .then((online) =>
                        this.events.signal({
                            kind: "probeReply",
                            replyTo: signal.replyTo,
                            online,
                        }),
                    );
                return;
            }
        }
    }

    /** Прогресс в БД — не чаще раза в TASK_PROGRESS_THROTTLE_MS; смена этапа — сразу */
    private progressReporter(taskId: string, local: RunningTask) {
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
            if (!update || local.released) return writing;
            lastWrite = Date.now();
            writing = writing
                .then(() =>
                    this.prisma.task.updateMany({
                        where: this.owned(taskId),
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
}

/** Выполняющаяся в этом процессе задача: отмена, «убранные» элементы пакета, «Проверить сейчас» */
class RunningTask {
    readonly skipped: Set<number>;
    /** Задача больше не наша (аренду забрали / процесс останавливается) — ничего не пишем */
    released = false;
    private readonly listeners = new Set<(index: number) => void>();
    private readonly probes = new Set<() => Promise<boolean>>();

    constructor(
        readonly type: Parameters<TaskHandlerRegistry["get"]>[0],
        readonly controller: AbortController,
        skipped: number[],
    ) {
        this.skipped = new Set(skipped);
    }

    release(): void {
        this.released = true;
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
