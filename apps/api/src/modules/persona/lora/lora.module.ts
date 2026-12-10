import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { AiToolkitModule } from "@/infrastructure/ai-toolkit/ai-toolkit.module";
import { LoraController } from "@/modules/persona/lora/lora.controller";
import { LoraService } from "@/modules/persona/lora/lora.service";
import { AiModelsModule } from "@/modules/ai-models/ai-models.module";
import { TaskModule } from "@/modules/task/task.module";

@Module({
    imports: [
        PrismaModule,
        ImageModule,
        AiToolkitModule,
        AiModelsModule,
        TaskModule,
    ],
    controllers: [LoraController],
    providers: [LoraService],
    exports: [LoraService],
})
export class LoraModule {}
