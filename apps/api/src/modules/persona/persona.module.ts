import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { PersonaController } from "@/modules/persona/persona.controller";
import { PersonaService } from "@/modules/persona/persona.service";
import { DatasetModule } from "@/modules/persona/dataset/dataset.module";
import { LoraModule } from "@/modules/persona/lora/lora.module";
import { TaskModule } from "@/modules/task/task.module";

@Module({
    imports: [PrismaModule, ImageModule, DatasetModule, LoraModule, TaskModule],
    controllers: [PersonaController],
    providers: [PersonaService],
    exports: [PersonaService],
})
export class PersonaModule {}
