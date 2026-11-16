import {
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
    OnModuleInit,
} from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { Prisma } from "@/generated/prisma";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { QUEUE } from "@/infrastructure/queue/queue.config";
import { isRedisConnectionError } from "@/infrastructure/queue/queue.utils";
import { AdminActor, isSuperAdmin } from "@/modules/auth/auth.type";
import { assertPersonaAccess } from "@/modules/persona/persona.access";
import { TaskHandlerRegistry } from "@/modules/task/task-handler.registry";
import { taskAccessWhere } from "@/modules/task/task.access";
import {
    TASK_ERROR,
    TASK_JOB_NAME,
    TASK_JOB_OPTIONS,
} from "@/modules/task/task.config";
import { serializeTaskError } from "@/modules/task/task.error";
import { TaskEventsService } from "@/modules/task/task.events";
import {
    mapTask,
    taskInclude,
    TaskWithRelations,
} from "@/modules/task/task.mapper";
import { TaskRunner } from "@/modules/task/task.runner";
import { TaskWatchdog } from "@/modules/task/task.watchdog";
import { TaskError, TaskHandler, TaskJobData } from "@/modules/task/task.types";
import { ValidationException } from "@/common/exception/validation.exception";
import { I18nService } from "nestjs-i18n";
import { MessageStructure } from "@myorg/shared/i18n";
import {
    ACTIVE_TASK_STATUSES,
    PagedResult,
    RETRYABLE_TASK_STATUSES,
    TaskDto,
    TaskProbeDto,
    TaskStatus,
    TaskType,
} from "@myorg/shared/dto";

/** Задачи-пакеты, где можно убрать отдельный элемент */
const SKIPPABLE_TYPES = new Set<TaskType>([
    "GENERATE_DATASET_IMAGES",
    "DESCRIBE_DATASET_IMAGES",
]);

export interface TaskListQuery {
    page: number;
    limit: number;
    /** Статус или "active" (в очереди + выполняется) */
    status?: TaskStatus | "active";
    type?: TaskType;
    personaId?: string;
    /** Только SUPERADMIN */
    ownerId?: string;
}

@Injectable()
export class TaskService implements OnModuleInit {
    private readonly logger = new Logger(TaskService.name);

    constructor(
        private prisma: PrismaService,
        private registry: TaskHandlerRegistry,
        private events: TaskEventsService,
        private runner: TaskRunner,
        private watchdog: TaskWatchdog,
        private i18n: I18nService<MessageStructure>,
        @InjectQueue(QUEUE.TASKS) private readonly queue: Queue<TaskJobData>,
    ) {}

    onModuleInit() {
        // Потерю соединения логирует RedisHealthService — здесь только прочие ошибки очереди
        this.queue.on("error", (error: Error) => {
            if (isRedisConnectionError(error)) return;
            this.logger.error("Queue error", error.stack);
        });
    }

    // ── Создание ──────────────────────────────────────────────────────────────

    /**
     * Создать задачу и поставить в очередь. Параметры проверяются схемой обработчика.
     * Вызывают другие модули (генерация, обучение…) и «Демо».
     */
    async create(
        actor: AdminActor,
        type: TaskType,
        params: unknown,
        personaId?: string,
        retryOfId?: string,
    ): Promise<TaskDto> {
        const handler = this.registry.get(type);
        if (!handler) throw new BadRequestException(TASK_ERROR.UNKNOWN_TYPE);
        const parsed = handler.paramsSchema.safeParse(params);
        if (!parsed.success)
            throw new BadRequestException(TASK_ERROR.INVALID_PARAMS);
        if (personaId) await assertPersonaAccess(this.prisma, actor, personaId);
        await this.assertCanStart(handler, parsed.data);

        const task = await this.prisma.task.create({
            data: {
                type,
                ownerId: actor.admin.id,
                personaId: personaId ?? null,
                params: parsed.data as Prisma.InputJsonValue,
                retryOfId: retryOfId ?? null,
            },
            include: taskInclude,
        });

        // Сразу видна во всех открытых вкладках (статус «в очереди»)
        this.events.publish(task.id);
        await this.enqueue(task.id);
        return this.get(actor, task.id);
    }

    /**
     * Проверка обработчика «можно ли запускать» (ComfyUI отвечает и т.п.). Нельзя — ошибка
     * с переводом: в форме — над кнопкой, у «Повторить» / «Доделать» — уведомлением. Задача не создаётся.
     */
    private async assertCanStart(
        handler: TaskHandler,
        params: unknown,
    ): Promise<void> {
        try {
            await handler.assertCanStart?.(params);
        } catch (error) {
            if (!(error instanceof TaskError)) throw error;
            throw new ValidationException<Record<string, unknown>>({
                root: [
                    {
                        message: this.i18n.t(error.key as never),
                        type: "error",
                    },
                ],
            });
        }
    }

    /** Поставить в BullMQ (jobId = id задачи — повторная постановка не дублирует) */
    async enqueue(taskId: string): Promise<void> {
        try {
            await this.queue.add(
                TASK_JOB_NAME,
                { taskId },
                { ...TASK_JOB_OPTIONS, jobId: taskId },
            );
        } catch (error) {
            this.logger.error(
                `Failed to enqueue task ${taskId}`,
                (error as Error).stack,
            );
            await this.prisma.task.updateMany({
                where: { id: taskId, status: "QUEUED" },
                data: {
                    status: "FAILED",
                    error: TASK_ERROR.QUEUE_UNAVAILABLE,
                    errorData: serializeTaskError(error, {
                        where: "enqueue",
                    }) as Prisma.InputJsonObject,
                    finishedAt: new Date(),
                },
            });
            this.events.publish(taskId);
        }
    }

    // ── Чтение ────────────────────────────────────────────────────────────────

    async getAll(
        actor: AdminActor,
        { page, limit, status, type, personaId, ownerId }: TaskListQuery,
    ): Promise<PagedResult<TaskDto>> {
        const where: Prisma.TaskWhereInput = {
            ...taskAccessWhere(actor),
            ...(isSuperAdmin(actor) && ownerId && { ownerId }),
            ...(status === "active"
                ? { status: { in: [...ACTIVE_TASK_STATUSES] } }
                : status && { status }),
            ...(type && { type }),
            ...(personaId && { personaId }),
        };
        const [tasks, total] = await Promise.all([
            this.prisma.task.findMany({
                where,
                include: taskInclude,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.task.count({ where }),
        ]);
        return {
            data: tasks.map((t) => this.map(actor, t)),
            meta: { page, limit, total, pageCount: Math.ceil(total / limit) },
        };
    }

    async get(actor: AdminActor, id: string): Promise<TaskDto> {
        return this.map(actor, await this.find(actor, id));
    }

    /** Сколько задач в работе — для счётчика в сайдбаре и шапке */
    async activeCount(actor: AdminActor): Promise<number> {
        return this.prisma.task.count({
            where: {
                ...taskAccessWhere(actor),
                status: { in: [...ACTIVE_TASK_STATUSES] },
            },
        });
    }

    // ── Отмена и повтор ───────────────────────────────────────────────────────

    /**
     * В очереди — снимаем сразу. Выполняется — помечаем: обработчик остановится
     * (в этом процессе — мгновенно, в другом — на ближайшем пульсе).
     */
    async cancel(actor: AdminActor, id: string): Promise<TaskDto> {
        const task = await this.find(actor, id);

        if (task.status === "QUEUED") {
            const { count } = await this.prisma.task.updateMany({
                where: { id, status: "QUEUED" },
                data: {
                    status: "CANCELLED",
                    cancelRequested: true,
                    finishedAt: new Date(),
                },
            });
            if (count > 0) {
                await this.queue.remove(id).catch(() => undefined);
                this.events.publish(id);
                return this.get(actor, id);
            }
            // Успела запуститься — отменяем как выполняющуюся
        }

        const { count } = await this.prisma.task.updateMany({
            where: { id, status: "RUNNING" },
            data: { cancelRequested: true },
        });
        if (count === 0) throw new BadRequestException("tasks.error.notActive");
        this.runner.abortLocal(id);
        this.events.publish(id);
        return this.get(actor, id);
    }

    /**
     * Убрать один элемент пакета: ещё не начатый — пропустится, идущий — прервётся,
     * остальные продолжатся. Только для задач-пакетов (генерация фото).
     */
    async skip(actor: AdminActor, id: string, index: number): Promise<TaskDto> {
        const task = await this.find(actor, id);
        if (!SKIPPABLE_TYPES.has(task.type)) {
            throw new BadRequestException("tasks.error.notSkippable");
        }
        if (!ACTIVE_TASK_STATUSES.includes(task.status)) {
            throw new BadRequestException("tasks.error.notActive");
        }
        if (!task.skipItems.includes(index)) {
            await this.prisma.task.updateMany({
                where: { id, status: { in: [...ACTIVE_TASK_STATUSES] } },
                data: { skipItems: { push: index } },
            });
            this.runner.skipLocal(id, index);
            this.events.publish(id);
        }
        // Убрали всё, что ещё не готово — делать нечего: отменяем задачу сразу
        // (иначе ждущая в очереди так и висела бы до своей очереди)
        // (только ждущую: идущая закончит сама — иначе гонка «отменить» с её завершением)
        if (task.status === "QUEUED" && this.nothingLeft(task, index)) {
            return this.cancel(actor, id);
        }
        return this.get(actor, id);
    }

    /** Все элементы пакета либо готовы, либо убраны (с учётом только что убранного) */
    private nothingLeft(task: TaskWithRelations, index: number): boolean {
        // Размер пакета: count (генерация) или число фото (описание)
        const params = task.params as { count?: unknown; imageIds?: unknown };
        const count = Array.isArray(params.imageIds)
            ? params.imageIds.length
            : Number(params.count);
        if (!Number.isInteger(count) || count <= 0) return false;
        const done = Object.keys(
            ((task.result as { items?: Record<string, string> } | null)
                ?.items ?? {}) as object,
        ).map(Number);
        const closed = new Set([...task.skipItems, index, ...done]);
        for (let i = 0; i < count; i++) if (!closed.has(i)) return false;
        return true;
    }

    /**
     * «Проверить сейчас»: если процесс, выполнявший задачу, пропал (нет пульса) — продолжить
     * немедленно, не дожидаясь сторожа. Задача жива — просто вернуть как есть.
     */
    async check(actor: AdminActor, id: string): Promise<TaskDto> {
        await this.find(actor, id);
        await this.watchdog.checkNow(id);
        return this.get(actor, id);
    }

    /**
     * «Проверить сейчас», пока задача ждёт ComfyUI: внеочередная проверка, не сбивает
     * таймер попыток и не тратит попытку. Отвечает — задача сразу продолжает.
     */
    async probe(actor: AdminActor, id: string): Promise<TaskProbeDto> {
        const task = await this.find(actor, id);
        if (task.status !== "RUNNING") return { online: null };
        return { online: await this.runner.probeLocal(id) };
    }

    /** Новая задача с теми же параметрами; исходная остаётся в истории */
    async retry(actor: AdminActor, id: string): Promise<TaskDto> {
        const task = await this.find(actor, id);
        if (!RETRYABLE_TASK_STATUSES.includes(task.status)) {
            throw new BadRequestException("tasks.error.notRetryable");
        }
        // Обработчик может повторить только недостающее (например, несделанные фото пакета)
        const handler = this.registry.get(task.type);
        let params: unknown = task.params;
        if (handler?.retryParams) {
            const parsed = handler.paramsSchema.safeParse(task.params);
            if (!parsed.success)
                throw new BadRequestException(TASK_ERROR.INVALID_PARAMS);
            params = handler.retryParams(
                parsed.data,
                task.result,
                task.skipItems,
            );
            if (params === null) {
                throw new BadRequestException("tasks.error.nothingToRetry");
            }
        }
        return this.create(
            actor,
            task.type,
            params,
            task.personaId ?? undefined,
            task.id,
        );
    }

    // ── Для других модулей ────────────────────────────────────────────────────

    /** Есть ли незавершённые задачи по персоне (нельзя удалять персону) */
    async hasActiveForPersona(personaId: string): Promise<boolean> {
        const count = await this.prisma.task.count({
            where: { personaId, status: { in: [...ACTIVE_TASK_STATUSES] } },
        });
        return count > 0;
    }

    /** Идёт ли генерация в этот набор (нельзя удалять набор и переносить/удалять его фото) */
    async hasActiveForDataset(datasetId: string): Promise<boolean> {
        const count = await this.prisma.task.count({
            where: {
                type: "GENERATE_DATASET_IMAGES",
                status: { in: [...ACTIVE_TASK_STATUSES] },
                params: { path: ["datasetId"], equals: datasetId },
            },
        });
        return count > 0;
    }

    /**
     * Отменить все незавершённые задачи админа — перед удалением его аккаунта.
     * В очереди — сразу «отменена»; выполняющиеся получают отмену (остановятся на ближайшем пульсе).
     */
    async cancelAllOfOwner(ownerId: string): Promise<void> {
        const active = await this.prisma.task.findMany({
            where: { ownerId, status: { in: [...ACTIVE_TASK_STATUSES] } },
            select: { id: true, status: true },
        });
        if (active.length === 0) return;

        const queued = active
            .filter((t) => t.status === "QUEUED")
            .map((t) => t.id);
        await this.prisma.task.updateMany({
            where: { id: { in: queued }, status: "QUEUED" },
            data: {
                status: "CANCELLED",
                cancelRequested: true,
                finishedAt: new Date(),
            },
        });
        await Promise.all(
            queued.map((id) => this.queue.remove(id).catch(() => undefined)),
        );

        await this.prisma.task.updateMany({
            where: { ownerId, status: "RUNNING" },
            data: { cancelRequested: true },
        });
        active.forEach(({ id }) => {
            this.runner.abortLocal(id);
            this.events.publish(id);
        });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private async find(
        actor: AdminActor,
        id: string,
    ): Promise<TaskWithRelations> {
        const task = await this.prisma.task.findFirst({
            where: taskAccessWhere(actor, id),
            include: taskInclude,
        });
        if (!task) throw new NotFoundException();
        return task;
    }

    private map(actor: AdminActor, task: TaskWithRelations): TaskDto {
        return mapTask(task, isSuperAdmin(actor));
    }
}
