import { Inject, Injectable } from "@nestjs/common";
import { RESUMABLE_TASK_TYPES, TaskType } from "@myorg/shared/dto";
import { TaskHandler } from "@/modules/task/task.types";

/** Токен списка обработчиков (собирается в task.module.ts) */
export const TASK_HANDLERS = Symbol("TASK_HANDLERS");

/** Реестр обработчиков задач по типу — как реестр моделей */
@Injectable()
export class TaskHandlerRegistry {
    private readonly byType = new Map<TaskType, TaskHandler>();

    constructor(@Inject(TASK_HANDLERS) handlers: TaskHandler[]) {
        for (const handler of handlers) {
            if (this.byType.has(handler.type)) {
                throw new Error(
                    `Обработчик задач «${handler.type}» зарегистрирован дважды`,
                );
            }
            // Интерфейс решает по RESUMABLE_TASK_TYPES — расходиться с обработчиком нельзя
            if (
                !!handler.resumable !==
                RESUMABLE_TASK_TYPES.includes(handler.type)
            ) {
                throw new Error(
                    `Обработчик «${handler.type}»: resumable не совпадает с RESUMABLE_TASK_TYPES`,
                );
            }
            this.byType.set(handler.type, handler);
        }
    }

    get(type: TaskType): TaskHandler | undefined {
        return this.byType.get(type);
    }
}
