import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from "@nestjs/common";
import { Redis } from "ioredis";
import { Observable, Subject } from "rxjs";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
    isRedisConnectionError,
    redisConnectionOptions,
} from "@/infrastructure/queue/queue.utils";
import {
    TASK_EVENTS_CHANNEL,
    TASK_SIGNALS_CHANNEL,
} from "@/modules/task/task.config";
import { taskInclude, TaskWithRelations } from "@/modules/task/task.mapper";

/** Сигналы исполнителю (между процессами); см. TASK_SIGNALS_CHANNEL */
export type TaskSignal =
    | { kind: "wake" }
    | { kind: "cancel"; taskId: string }
    | { kind: "skip"; taskId: string; index: number }
    | { kind: "probe"; taskId: string; replyTo: string }
    | { kind: "probeReply"; replyTo: string; online: boolean | null };

const isSignal = (v: unknown): v is TaskSignal =>
    !!v &&
    typeof v === "object" &&
    typeof (v as { kind?: unknown }).kind === "string";

/**
 * Живые обновления задач.
 * Кто бы ни изменил задачу (раннер, сторож, отмена — в этом или другом процессе),
 * он публикует её id в Redis. Каждый процесс API подписан на канал, перечитывает задачу
 * из БД один раз и раздаёт её всем своим SSE-подпискам (фильтр по правам — в контроллере).
 */
@Injectable()
export class TaskEventsService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(TaskEventsService.name);
    private publisher!: Redis;
    private subscriber!: Redis;
    private readonly updates = new Subject<TaskWithRelations>();
    private readonly signalListeners = new Set<(s: TaskSignal) => void>();

    constructor(private prisma: PrismaService) {}

    onModuleInit() {
        this.publisher = new Redis(redisConnectionOptions());
        // Подписчик — отдельное соединение: в режиме подписки другие команды Redis запрещены
        this.subscriber = new Redis(redisConnectionOptions());

        // Потерю соединения логирует RedisHealthService — здесь только прочие ошибки
        const onError = (error: Error) => {
            if (isRedisConnectionError(error)) return;
            this.logger.error("Redis error", error.stack);
        };
        this.publisher.on("error", onError);
        this.subscriber.on("error", onError);

        // ioredis сам переподписывается после переподключения
        this.subscriber
            .subscribe(TASK_EVENTS_CHANNEL, TASK_SIGNALS_CHANNEL)
            .catch(onError);
        this.subscriber.on("message", (channel: string, message: string) => {
            if (channel === TASK_EVENTS_CHANNEL) void this.handle(message);
            else if (channel === TASK_SIGNALS_CHANNEL) this.dispatch(message);
        });
    }

    async onModuleDestroy() {
        this.updates.complete();
        await Promise.all(
            [this.publisher, this.subscriber].map((c) =>
                c.quit().catch(() => c.disconnect()),
            ),
        );
    }

    /** Сообщить, что задача изменилась. Ошибка Redis не ломает работу — только лог */
    publish(taskId: string): void {
        this.publisher
            ?.publish(TASK_EVENTS_CHANNEL, JSON.stringify({ taskId }))
            .catch((e: Error) => {
                if (!isRedisConnectionError(e)) {
                    this.logger.warn(
                        `Publish failed [${taskId}]: ${e.message}`,
                    );
                }
            });
    }

    /**
     * Сигнал исполнителю (в любом процессе, этот тоже получит). Потеря не страшна:
     * всё нужное лежит в БД, исполнитель увидит это на ближайшем опросе или пульсе
     */
    signal(signal: TaskSignal): void {
        this.publisher
            ?.publish(TASK_SIGNALS_CHANNEL, JSON.stringify(signal))
            .catch((e: Error) => {
                if (!isRedisConnectionError(e)) {
                    this.logger.warn(
                        `Signal failed [${signal.kind}]: ${e.message}`,
                    );
                }
            });
    }

    /** Подписка на сигналы; возвращает отписку */
    onSignal(listener: (signal: TaskSignal) => void): () => void {
        this.signalListeners.add(listener);
        return () => this.signalListeners.delete(listener);
    }

    /** Поток изменённых задач этого процесса (для SSE) */
    updates$(): Observable<TaskWithRelations> {
        return this.updates.asObservable();
    }

    private dispatch(message: string): void {
        let signal: unknown;
        try {
            signal = JSON.parse(message);
        } catch {
            return;
        }
        if (!isSignal(signal)) return;
        for (const listener of this.signalListeners) {
            try {
                listener(signal);
            } catch (e) {
                this.logger.warn(`Signal listener failed`, e as Error);
            }
        }
    }

    private async handle(message: string): Promise<void> {
        let taskId: unknown;
        try {
            taskId = (JSON.parse(message) as { taskId?: unknown }).taskId;
        } catch {
            return;
        }
        if (typeof taskId !== "string") return;
        // Нет SSE-подписчиков — не ходим в БД зря
        if (!this.updates.observed) return;

        const task = await this.prisma.task
            .findUnique({ where: { id: taskId }, include: taskInclude })
            .catch((e: Error) => {
                this.logger.warn(
                    `Task reload failed [${taskId}]: ${e.message}`,
                );
                return null;
            });
        if (task) this.updates.next(task);
    }
}
