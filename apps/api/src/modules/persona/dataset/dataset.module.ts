import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { DatasetController } from "@/modules/persona/dataset/dataset.controller";
import { DatasetService } from "@/modules/persona/dataset/dataset.service";
import { SharedPhotosController } from "@/modules/persona/dataset/shared-photos.controller";
import { AiModelsModule } from "@/modules/ai-models/ai-models.module";
import { TaskModule } from "@/modules/task/task.module";

@Module({
    imports: [PrismaModule, ImageModule, AiModelsModule, TaskModule],
    controllers: [DatasetController, SharedPhotosController],
    providers: [DatasetService],
    exports: [DatasetService],
})
export class DatasetModule {}
