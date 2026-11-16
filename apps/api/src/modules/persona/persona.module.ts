import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { PersonaController } from "@/modules/persona/persona.controller";
import { PersonaService } from "@/modules/persona/persona.service";

@Module({
    imports: [PrismaModule, ImageModule],
    controllers: [PersonaController],
    providers: [PersonaService],
    exports: [PersonaService],
})
export class PersonaModule {}
