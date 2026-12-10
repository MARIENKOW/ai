import { Prisma } from "@/generated/prisma";
import {
    MANUAL_RESUME_TASK_TYPES,
    RESUME_TASK_STATUSES,
    TaskDto,
} from "@myorg/shared/dto";

export const taskInclude = {
    persona: { select: { id: true, name: true } },
    owner: { select: { id: true, email: true } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{
    include: typeof taskInclude;
}>;

const asRecord = <T>(v: unknown): T | null =>
    v && typeof v === "object" && !Array.isArray(v) ? (v as T) : null;

/** superAdmin — добавляет владельца и «сырую» ошибку (в стеке — внутренности сервера) */
export const mapTask = (
    task: TaskWithRelations,
    superAdmin: boolean,
): TaskDto => ({
    id: task.id,
    type: task.type,
    status: task.status,
    progress: task.progress,
    stage: task.stage ?? null,
    stageParams: asRecord(task.stageParams),
    error: task.error ?? null,
    errorData: superAdmin ? asRecord(task.errorData) : null,
    attempts: task.attempts,
    cancelRequested: task.cancelRequested,
    skipItems: task.skipItems,
    heartbeatAt: task.heartbeatAt?.toISOString() ?? null,
    canResume:
        MANUAL_RESUME_TASK_TYPES.includes(task.type) &&
        RESUME_TASK_STATUSES.includes(task.status),
    persona: task.persona
        ? { id: task.persona.id, name: task.persona.name }
        : null,
    owner: superAdmin ? { id: task.owner.id, email: task.owner.email } : null,
    params: asRecord(task.params) ?? {},
    result: asRecord(task.result),
    retryOfId: task.retryOfId ?? null,
    createdAt: task.createdAt.toISOString(),
    startedAt: task.startedAt?.toISOString() ?? null,
    finishedAt: task.finishedAt?.toISOString() ?? null,
});
