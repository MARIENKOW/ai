import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { PersonaController } from "@/modules/persona/persona.controller";
import { PersonaService } from "@/modules/persona/persona.service";
import { DatasetModule } from "@/modules/persona/dataset/dataset.module";
import { PersonaModelModule } from "@/modules/persona/model/model.module";

@Module({
    imports: [PrismaModule, ImageModule, DatasetModule, PersonaModelModule],
    controllers: [PersonaController],
    providers: [PersonaService],
    exports: [PersonaService],
})
export class PersonaModule {}
