import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { AiModelsModule } from "@/modules/ai-models/ai-models.module";
import { PersonaModelController } from "@/modules/persona/model/model.controller";
import { PersonaModelService } from "@/modules/persona/model/model.service";

@Module({
    imports: [PrismaModule, AiModelsModule],
    controllers: [PersonaModelController],
    providers: [PersonaModelService],
    exports: [PersonaModelService],
})
export class PersonaModelModule {}
