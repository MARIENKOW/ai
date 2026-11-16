import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { AiModelsController } from "@/modules/ai-models/ai-models.controller";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";

@Module({
    imports: [PrismaModule],
    controllers: [AiModelsController],
    providers: [AiModelsService],
    exports: [AiModelsService],
})
export class AiModelsModule {}
