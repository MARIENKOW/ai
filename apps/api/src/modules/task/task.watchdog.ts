import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnModuleDestroy,
} from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { Prisma } from "@/generated/prisma";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { QUEUE } from "@/infrastructure/queue/queue.config";
import {
    TASK_ERROR,
    TASK_JOB_NAME,
    TASK_CHECK_AFTER_MS,
    TASK_JOB_OPTIONS,
    TASK_MAX_RESUMES,
    TASK_STALE_MS,
    TASK_WATCHDOG_INTERVAL_MS,
} from "@/modules/task/task.config";
import { TaskEventsService } from "@/modules/task/task.events";
import { TaskHandlerRegistry } from "@/modules/task/task-handler.registry";
import { TaskJobData } from "@/modules/task/task.types";

/**
 * Сторож задач:
 * - «выполняется», но пульса нет дольше TASK_STALE_MS → «прервана» (процесс упал / перезапуск);
 * - при старте — сверка БД ↔ BullMQ: задачи «в очереди», которых нет в Redis
 *   (например, Redis очистили), ставятся в очередь заново.
 */
@Injectable()
export class TaskWatchdog implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(TaskWatchdog.name);
    private timer: NodeJS.Timeout | null = null;
    private bootCheck: NodeJS.Timeout | null = null;

    constructor(
        private prisma: PrismaService,
        private events: TaskEventsService,
        private registry: TaskHandlerRegistry,
        @InjectQueue(QUEUE.TASKS) private readonly queue: Queue<TaskJobData>,
    ) {}

    async onApplicationBootstrap() {
        // При старте этот процесс точно ничего не выполняет: задачи без пульса дольше 2 пульсов —
        // осиротевшие (живой работник пульсирует раз в 10 с). И ещё раз — когда пропавшие «дозреют»
        await this.markInterrupted(TASK_CHECK_AFTER_MS).catch((e) =>
            this.logger.warn("Interrupted check failed on start", e),
        );
        this.bootCheck = setTimeout(() => {
            this.markInterrupted(TASK_CHECK_AFTER_MS).catch((e) =>
                this.logger.warn("Interrupted check failed after start", e),
            );
        }, TASK_CHECK_AFTER_MS);
        await this.requeueLost().catch((e) =>
            this.logger.warn("Queue reconcile failed on start", e),
        );
        this.timer = setInterval(() => {
            this.markInterrupted().catch((e) =>
                this.logger.warn("Interrupted check failed", e),
            );
        }, TASK_WATCHDOG_INTERVAL_MS);
    }

    onModuleDestroy() {
        if (this.timer) clearInterval(this.timer);
        if (this.bootCheck) clearTimeout(this.bootCheck);
    }

    /**
     * «Проверить сейчас»: задача без пульса дольше TASK_CHECK_AFTER_MS — продолжить (или «прервана»)
     * немедленно, не дожидаясь сторожа. true — была осиротевшей и обработана.
     */
    async checkNow(id: string): Promise<boolean> {
        return (await this.markInterrupted(TASK_CHECK_AFTER_MS, id)).length > 0;
    }

    /** Обработать задачи без пульса дольше staleMs; возвращает id обработанных */
    private async markInterrupted(
        staleMs: number = TASK_STALE_MS,
        onlyId?: string,
    ): Promise<string[]> {
        const stale = await this.prisma.task.findMany({
            where: {
                status: "RUNNING",
                ...(onlyId && { id: onlyId }),
                OR: [
                    { heartbeatAt: null },
                    {
                        heartbeatAt: {
                            lt: new Date(Date.now() - staleMs),
                        },
                    },
                ],
            },
            select: {
                id: true,
                type: true,
                attempts: true,
                heartbeatAt: true,
                stage: true,
                progress: true,
            },
        });
        if (stale.length === 0) return [];

        // По одной: у каждой свои подробности (когда был последний пульс, на каком этапе)
        const ids: string[] = [];
        const handled: string[] = [];
        for (const t of stale) {
            // Продолжаемые задачи (генерация) — обратно в очередь: продолжат с того же места
            if (
                this.registry.get(t.type)?.resumable &&
                t.attempts <= TASK_MAX_RESUMES
            ) {
                const { count } = await this.prisma.task.updateMany({
                    where: { id: t.id, status: "RUNNING" },
                    data: {
                        status: "QUEUED",
                        stage: "tasks.stage.resuming",
                        stageParams: Prisma.DbNull,
                        heartbeatAt: null,
                    },
                });
                if (count > 0) {
                    handled.push(t.id);
                    await this.enqueueFresh(t.id);
                    this.events.publish(t.id);
                    this.logger.warn(`Task resumed after crash: ${t.id}`);
                }
                continue;
            }
            const { count } = await this.prisma.task.updateMany({
                where: { id: t.id, status: "RUNNING" },
                data: {
                    status: "INTERRUPTED",
                    error: TASK_ERROR.INTERRUPTED,
                    errorData: {
                        reason: "Heartbeat lost: the process running the task stopped (restart or crash)",
                        lastHeartbeatAt: t.heartbeatAt?.toISOString() ?? null,
                        staleAfterMs: TASK_STALE_MS,
                        stage: t.stage,
                        progress: t.progress,
                        at: new Date().toISOString(),
                    },
                    finishedAt: new Date(),
                    heartbeatAt: null,
                },
            });
            if (count > 0) ids.push(t.id);
        }
        if (ids.length > 0) {
            ids.forEach((id) => this.events.publish(id));
            this.logger.warn(`Tasks interrupted: ${ids.join(", ")}`);
        }
        return [...handled, ...ids];
    }

    private async requeueLost(): Promise<void> {
        const queued = await this.prisma.task.findMany({
            where: { status: "QUEUED" },
            select: { id: true },
            orderBy: { createdAt: "asc" },
        });
        for (const { id } of queued) {
            if (await this.enqueueFresh(id)) {
                this.logger.warn(`Task re-queued (lost in Redis): ${id}`);
            }
        }
    }

    /**
     * Поставить задачу в BullMQ, если её там нет или там лишь старая отработанная запись
     * (после падения процесса BullMQ помечает job «failed» — с тем же jobId новый не добавится).
     * true — добавили.
     */
    private async enqueueFresh(id: string): Promise<boolean> {
        const job = await this.queue.getJob(id);
        if (job) {
            const state = await job.getState();
            if (state !== "completed" && state !== "failed") return false;
            await job.remove().catch(() => undefined);
        }
        await this.queue.add(
            TASK_JOB_NAME,
            { taskId: id },
            { ...TASK_JOB_OPTIONS, jobId: id },
        );
        return true;
    }
}
