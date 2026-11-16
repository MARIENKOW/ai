import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ComfyUiModule } from "@/infrastructure/comfyui/comfyui.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { AiModelsModule } from "@/modules/ai-models/ai-models.module";
import { QUEUE } from "@/infrastructure/queue/queue.config";
import { DemoTaskHandler } from "@/modules/task/handlers/demo.handler";
import { GenerateDatasetImagesHandler } from "@/modules/task/handlers/generate-dataset-images.handler";
import { DescribeDatasetImagesHandler } from "@/modules/task/handlers/describe-dataset-images.handler";
import {
    TASK_HANDLERS,
    TaskHandlerRegistry,
} from "@/modules/task/task-handler.registry";
import { TaskController } from "@/modules/task/task.controller";
import { TaskEventsService } from "@/modules/task/task.events";
import { TaskRunner } from "@/modules/task/task.runner";
import { TaskService } from "@/modules/task/task.service";
import { TaskWatchdog } from "@/modules/task/task.watchdog";
import { TaskHandler } from "@/modules/task/task.types";

/** Обработчики задач. Новый тип = файл в handlers/ + строка здесь (и в TaskType в схеме) */
const HANDLERS = [
    DemoTaskHandler,
    GenerateDatasetImagesHandler,
    DescribeDatasetImagesHandler,
];

@Module({
    imports: [
        PrismaModule,
        ImageModule,
        ComfyUiModule,
        AiModelsModule,
        BullModule.registerQueue({ name: QUEUE.TASKS }),
    ],
    controllers: [TaskController],
    providers: [
        ...HANDLERS,
        {
            provide: TASK_HANDLERS,
            useFactory: (...handlers: TaskHandler[]) => handlers,
            inject: HANDLERS,
        },
        TaskHandlerRegistry,
        TaskEventsService,
        TaskRunner,
        TaskService,
        TaskWatchdog,
    ],
    exports: [TaskService],
})
export class TaskModule {}
