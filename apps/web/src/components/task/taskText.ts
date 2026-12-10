import { TaskDto } from "@myorg/shared/dto";
import { MessageKeyType } from "@myorg/shared/i18n";

type T = (
    key: MessageKeyType,
    values?: Record<string, string | number>,
) => string;

/** Ключ перевода (tasks.*) → текст; любой другой текст — как есть */
const translateOrRaw = (
    t: T,
    value: string,
    params?: Record<string, string | number> | null,
) =>
    value.startsWith("tasks.")
        ? t(value as MessageKeyType, params ?? undefined)
        : value;

export const taskTypeName = (t: T, task: Pick<TaskDto, "type">) =>
    t(`tasks.type.${task.type}` as MessageKeyType);

export const taskStage = (
    t: T,
    task: Pick<TaskDto, "stage" | "stageParams">,
) => (task.stage ? translateOrRaw(t, task.stage, task.stageParams) : null);

export const taskError = (t: T, task: Pick<TaskDto, "error">) =>
    task.error ? translateOrRaw(t, task.error) : null;

/** Ошибка одного фото пакета (ключ tasks.error.* или текст) */
export const itemErrorText = (t: T, error: string) => translateOrRaw(t, error);
