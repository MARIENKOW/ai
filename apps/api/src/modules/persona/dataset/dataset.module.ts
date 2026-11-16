import { Module } from "@nestjs/common";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { ImageModule } from "@/infrastructure/file/img/image.module";
import { DatasetController } from "@/modules/persona/dataset/dataset.controller";
import { DatasetService } from "@/modules/persona/dataset/dataset.service";

@Module({
    imports: [PrismaModule, ImageModule],
    controllers: [DatasetController],
    providers: [DatasetService],
    exports: [DatasetService],
})
export class DatasetModule {}
