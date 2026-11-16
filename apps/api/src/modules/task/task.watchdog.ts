import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnModuleDestroy,
} from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { QUEUE } from "@/infrastructure/queue/queue.config";
import {
    TASK_ERROR,
    TASK_JOB_NAME,
    TASK_JOB_OPTIONS,
    TASK_STALE_MS,
    TASK_WATCHDOG_INTERVAL_MS,
} from "@/modules/task/task.config";
import { TaskEventsService } from "@/modules/task/task.events";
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

    constructor(
        private prisma: PrismaService,
        private events: TaskEventsService,
        @InjectQueue(QUEUE.TASKS) private readonly queue: Queue<TaskJobData>,
    ) {}

    async onApplicationBootstrap() {
        await this.markInterrupted().catch((e) =>
            this.logger.warn("Interrupted check failed on start", e),
        );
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
    }

    private async markInterrupted(): Promise<void> {
        const stale = await this.prisma.task.findMany({
            where: {
                status: "RUNNING",
                OR: [
                    { heartbeatAt: null },
                    {
                        heartbeatAt: {
                            lt: new Date(Date.now() - TASK_STALE_MS),
                        },
                    },
                ],
            },
            select: {
                id: true,
                heartbeatAt: true,
                stage: true,
                progress: true,
            },
        });
        if (stale.length === 0) return;

        // По одной: у каждой свои подробности (когда был последний пульс, на каком этапе)
        const ids: string[] = [];
        for (const t of stale) {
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
        if (ids.length === 0) return;
        ids.forEach((id) => this.events.publish(id));
        this.logger.warn(`Tasks interrupted: ${ids.join(", ")}`);
    }

    private async requeueLost(): Promise<void> {
        const queued = await this.prisma.task.findMany({
            where: { status: "QUEUED" },
            select: { id: true },
            orderBy: { createdAt: "asc" },
        });
        for (const { id } of queued) {
            const job = await this.queue.getJob(id);
            if (job) continue;
            await this.queue.add(
                TASK_JOB_NAME,
                { taskId: id },
                { ...TASK_JOB_OPTIONS, jobId: id },
            );
            this.logger.warn(`Task re-queued (lost in Redis): ${id}`);
        }
    }
}
