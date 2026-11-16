import { Module } from "@nestjs/common";
import { ComfyUiModule } from "@/infrastructure/comfyui/comfyui.module";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { AiModelsController } from "@/modules/ai-models/ai-models.controller";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";

@Module({
    imports: [PrismaModule, ComfyUiModule],
    controllers: [AiModelsController],
    providers: [AiModelsService],
    exports: [AiModelsService],
})
export class AiModelsModule {}
