import {
    Body,
    Controller,
    DefaultValuePipe,
    MessageEvent,
    Get,
    Param,
    ParseEnumPipe,
    ParseIntPipe,
    ParseUUIDPipe,
    Post,
    Query,
    Sse,
} from "@nestjs/common";
import {
    filter,
    interval,
    map,
    merge,
    Observable,
    of,
    takeUntil,
    timer,
} from "rxjs";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import {
    TASK_LIST_MAX_LIMIT,
    TASK_SSE_MAX_LIFETIME_MS,
    TASK_SSE_PING_MS,
    TASK_SSE_RETRY_MS,
} from "@/modules/task/task.config";
import { TaskEventsService } from "@/modules/task/task.events";
import { mapTask } from "@/modules/task/task.mapper";
import { TaskService } from "@/modules/task/task.service";
import {
    PagedResult,
    TASK_STATUSES,
    TASK_TYPES,
    TaskDto,
    TaskProbeDto,
    TaskStatus,
    TaskType,
    TaskWorkersDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    DemoTaskParams,
    DemoTaskParamsSchema,
    SkipTaskItemDtoOutput,
    SkipTaskItemSchema,
} from "@myorg/shared/form";

const { path } = FULL_PATH_ENDPOINT.tasks;
const {
    activeCount,
    events,
    cancel,
    retry,
    demo,
    skip,
    check,
    probe,
    resume,
    workers,
} = ENDPOINT.tasks;

const STATUS_FILTER = Object.fromEntries(
    [...TASK_STATUSES, "active"].map((s) => [s, s]),
) as Record<TaskStatus | "active", TaskStatus | "active">;
const TYPE_FILTER = Object.fromEntries(TASK_TYPES.map((t) => [t, t])) as Record<
    TaskType,
    TaskType
>;

/** Права проверяет сервис: админ — свои задачи, SUPERADMIN — все */
@Auth("ADMIN")
@Controller(path)
export class TaskController {
    constructor(
        private readonly service: TaskService,
        private readonly events: TaskEventsService,
    ) {}

    @Get()
    getAll(
        @CurrentActor() actor: AdminActor,
        @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
        @Query("status", new ParseEnumPipe(STATUS_FILTER, { optional: true }))
        status?: TaskStatus | "active",
        @Query("type", new ParseEnumPipe(TYPE_FILTER, { optional: true }))
        type?: TaskType,
        @Query("personaId", new ParseUUIDPipe({ optional: true }))
        personaId?: string,
        @Query("ownerId", new ParseUUIDPipe({ optional: true }))
        ownerId?: string,
    ): Promise<PagedResult<TaskDto>> {
        return this.service.getAll(actor, {
            page: Math.max(page, 1),
            limit: Math.min(Math.max(limit, 1), TASK_LIST_MAX_LIMIT),
            status,
            type,
            personaId,
            ownerId,
        });
    }

    /**
     * Живые обновления задач (Server-Sent Events). Админ получает только свои задачи,
     * SUPERADMIN — все. Пинг держит соединение; через TASK_SSE_MAX_LIFETIME_MS поток
     * закрывается — браузер переподключится и заново пройдёт авторизацию.
     */
    @Sse(events.path)
    stream(@CurrentActor() actor: AdminActor): Observable<MessageEvent> {
        // Не isSuperAdmin(): этот type guard сужает actor до never в ветке «иначе»
        const superAdmin = actor.role === "SUPERADMIN";
        const adminId = actor.admin.id;
        const updates = this.events.updates$().pipe(
            filter((task) => superAdmin || task.ownerId === adminId),
            map(
                (task): MessageEvent => ({
                    type: "task",
                    data: mapTask(task, superAdmin),
                }),
            ),
        );
        const ping = interval(TASK_SSE_PING_MS).pipe(
            map((): MessageEvent => ({ type: "ping", data: "" })),
        );
        const ready: MessageEvent = {
            type: "ready",
            data: "",
            retry: TASK_SSE_RETRY_MS,
        };
        return merge(of(ready), updates, ping).pipe(
            takeUntil(timer(TASK_SSE_MAX_LIFETIME_MS)),
        );
    }

    // Объявлены раньше :id — иначе "active-count" / "events" поймаются как id
    @Get(activeCount.path)
    async activeCount(
        @CurrentActor() actor: AdminActor,
    ): Promise<{ count: number }> {
        return { count: await this.service.activeCount(actor) };
    }

    /** Есть ли кому выполнять очередь (исполнители живы) и место задач в очереди */
    @Get(workers.path)
    workers(): Promise<TaskWorkersDto> {
        return this.service.workers();
    }

    @Get(":id")
    get(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<TaskDto> {
        return this.service.get(actor, id);
    }

    @Post(`:id/${cancel.path}`)
    cancel(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<TaskDto> {
        return this.service.cancel(actor, id);
    }

    /** «Проверить сейчас»: процесс задачи пропал — продолжить немедленно */
    @Post(`:id/${check.path}`)
    check(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<TaskDto> {
        return this.service.check(actor, id);
    }

    /** «Проверить сейчас», пока задача ждёт ComfyUI (попытки переподключения) */
    @Post(`:id/${probe.path}`)
    probe(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<TaskProbeDto> {
        return this.service.probe(actor, id);
    }

    /** Убрать один элемент пакета (крестик на плитке «Сгенерировать») */
    @Post(`:id/${skip.path}`)
    skip(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(SkipTaskItemSchema))
        body: SkipTaskItemDtoOutput,
    ): Promise<TaskDto> {
        return this.service.skip(actor, id, body.index);
    }

    /** «Продолжить» ту же задачу после ошибки / отмены / прерывания (готовое не переделывается) */
    @Post(`:id/${resume.path}`)
    resume(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<TaskDto> {
        return this.service.resume(actor, id);
    }

    @Post(`:id/${retry.path}`)
    retry(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<TaskDto> {
        return this.service.retry(actor, id);
    }

    /** Тестовая задача «Демо» — проверка системы задач без GPU */
    @Post(demo.path)
    @Auth("SUPERADMIN")
    runDemo(
        @CurrentActor() actor: AdminActor,
        @Body(new ZodValidationPipe(DemoTaskParamsSchema)) body: DemoTaskParams,
    ): Promise<TaskDto> {
        return this.service.create(actor, "DEMO", body);
    }
}
