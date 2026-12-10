import { Body, Controller, Delete, Get, Post } from "@nestjs/common";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { DatasetService } from "@/modules/persona/dataset/dataset.service";
import { SharedPhotosDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    DeleteDatasetImagesDtoOutput,
    DeleteDatasetImagesSchema,
    MoveSharedPhotosDtoOutput,
    MoveSharedPhotosSchema,
} from "@myorg/shared/form";

const { sharedPhotos } = ENDPOINT;

/** «Общая папка»: у каждого админа своя (SUPERADMIN — тоже только своя) */
@Auth("ADMIN")
@Controller(FULL_PATH_ENDPOINT.sharedPhotos.path)
export class SharedPhotosController {
    constructor(private readonly service: DatasetService) {}

    @Get()
    get(@CurrentActor() actor: AdminActor): Promise<SharedPhotosDto> {
        return this.service.getShared(actor);
    }

    /** В набор персоны */
    @Post(sharedPhotos.move.path)
    move(
        @CurrentActor() actor: AdminActor,
        @Body(new ZodValidationPipe(MoveSharedPhotosSchema))
        body: MoveSharedPhotosDtoOutput,
    ): Promise<void> {
        return this.service.moveFromShared(actor, body);
    }

    @Delete()
    delete(
        @CurrentActor() actor: AdminActor,
        @Body(new ZodValidationPipe(DeleteDatasetImagesSchema))
        body: DeleteDatasetImagesDtoOutput,
    ): Promise<void> {
        return this.service.deleteShared(actor, body.ids);
    }
}
