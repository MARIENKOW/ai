import { Module } from "@nestjs/common";
import { AiToolkitModule } from "@/infrastructure/ai-toolkit/ai-toolkit.module";
import { ComfyUiModule } from "@/infrastructure/comfyui/comfyui.module";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { AiModelsController } from "@/modules/ai-models/ai-models.controller";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { ModelLorasController } from "@/modules/ai-models/model-loras.controller";
import { ModelLorasService } from "@/modules/ai-models/model-loras.service";
import { LoraPicksService } from "@/modules/ai-models/lora-picks.service";
import { ModelVersionsController } from "@/modules/ai-models/model-versions.controller";
import { ModelVersionsService } from "@/modules/ai-models/model-versions.service";

@Module({
    imports: [PrismaModule, ComfyUiModule, AiToolkitModule],
    controllers: [
        AiModelsController,
        ModelLorasController,
        ModelVersionsController,
    ],
    providers: [
        AiModelsService,
        AiModelParamsService,
        ModelLorasService,
        LoraPicksService,
        ModelVersionsService,
    ],
    exports: [
        AiModelsService,
        AiModelParamsService,
        ModelLorasService,
        LoraPicksService,
        ModelVersionsService,
    ],
})
export class AiModelsModule {}
