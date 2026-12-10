import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Put,
    UploadedFiles,
    UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { ImageFilesValidationPipe } from "@/infrastructure/file/img/pipes/imageFiles.pipe";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import {
    DATASET_UPLOAD_FIELD,
    DATASET_UPLOAD_VALIDATION,
} from "@/modules/persona/dataset/dataset.config";
import { DatasetService } from "@/modules/persona/dataset/dataset.service";
import {
    DatasetImageDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
    TaskDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreatePersonaDatasetDtoOutput,
    CreatePersonaDatasetSchema,
    DATASET_UPLOAD_MAX_FILES,
    DeleteDatasetImagesDtoOutput,
    DeleteDatasetImagesSchema,
    GenerateDatasetImagesDtoOutput,
    GenerateDatasetImagesSchema,
    AugmentDatasetImagesDtoOutput,
    AugmentDatasetImagesSchema,
    DescribeDatasetImagesDtoOutput,
    DescribeDatasetImagesSchema,
    MoveDatasetImagesDtoOutput,
    MoveDatasetImagesSchema,
    ReorderDatasetImagesDtoOutput,
    ReorderDatasetImagesSchema,
    UpdateDatasetImageDtoOutput,
    UpdateDatasetImageSchema,
    UpdatePersonaDatasetDtoOutput,
    UpdatePersonaDatasetSchema,
} from "@myorg/shared/form";

const { datasets } = ENDPOINT.personas;
const { images } = datasets;
const path = `${FULL_PATH_ENDPOINT.personas.path}/:personaId/${datasets.path}`;

/** Права проверяет сервис через персону: владелец — свои, SUPERADMIN — все */
@Auth("ADMIN")
@Controller(path)
export class DatasetController {
    constructor(private readonly service: DatasetService) {}

    @Get()
    getAll(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
    ): Promise<PersonaDatasetDto[]> {
        return this.service.getAll(actor, personaId);
    }

    @Get(":id")
    get(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<PersonaDatasetDetailsDto> {
        return this.service.get(actor, personaId, id);
    }

    @Post()
    create(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Body(new ZodValidationPipe(CreatePersonaDatasetSchema))
        body: CreatePersonaDatasetDtoOutput,
    ): Promise<PersonaDatasetDto> {
        return this.service.create(actor, personaId, body);
    }

    @Patch(":id")
    update(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdatePersonaDatasetSchema))
        body: UpdatePersonaDatasetDtoOutput,
    ): Promise<PersonaDatasetDto> {
        return this.service.update(actor, personaId, id, body);
    }

    @Delete(":id")
    delete(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<void> {
        return this.service.delete(actor, personaId, id);
    }

    /** «Сгенерировать» фото в набор (или в «Запас») — задача; фото появляются по мере готовности */
    @Post(`:id/${datasets.generate.path}`)
    generate(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(GenerateDatasetImagesSchema))
        body: GenerateDatasetImagesDtoOutput,
    ): Promise<TaskDto> {
        return this.service.generate(actor, personaId, id, body);
    }

    /** «Дополнить»: новые фото той же персоны по её фото (модель правки) — задача генерации */
    @Post(`:id/${datasets.augment.path}`)
    augment(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(AugmentDatasetImagesSchema))
        body: AugmentDatasetImagesDtoOutput,
    ): Promise<TaskDto> {
        return this.service.augment(actor, personaId, id, body);
    }

    /**
     * «Описать фото»: подпись для обучения или промпт для генерации (Florence-2) — задача;
     * save — записать в подпись фото
     */
    @Post(`:id/${datasets.describe.path}`)
    describe(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(DescribeDatasetImagesSchema))
        body: DescribeDatasetImagesDtoOutput,
    ): Promise<TaskDto> {
        return this.service.describe(actor, personaId, id, body);
    }

    // ── Фото ──────────────────────────────────────────────────────────────────

    @Post(`:id/${images.path}`)
    @UseInterceptors(
        // +1: чтобы «слишком много файлов» дошло до pipe с понятной ошибкой,
        // а не оборвалось в multer
        FilesInterceptor(DATASET_UPLOAD_FIELD, DATASET_UPLOAD_MAX_FILES + 1, {
            storage: memoryStorage(),
        }),
    )
    uploadImages(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @UploadedFiles(new ImageFilesValidationPipe(DATASET_UPLOAD_VALIDATION))
        files: Express.Multer.File[],
    ): Promise<DatasetImageDto[]> {
        return this.service.uploadImages(actor, personaId, id, files);
    }

    /** В свою общую папку (фото без персоны) */
    @Post(`:id/${images.path}/${images.toShared.path}`)
    moveToShared(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(DeleteDatasetImagesSchema))
        body: DeleteDatasetImagesDtoOutput,
    ): Promise<void> {
        return this.service.moveToShared(actor, personaId, id, body.ids);
    }

    /** Перенести фото в другой набор этой персоны */
    @Post(`:id/${images.path}/${images.move.path}`)
    moveImages(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(MoveDatasetImagesSchema))
        body: MoveDatasetImagesDtoOutput,
    ): Promise<void> {
        return this.service.moveImages(actor, personaId, id, body);
    }

    // order объявлен раньше :imageId — иначе "order" поймается как id
    @Put(`:id/${images.path}/${images.order.path}`)
    reorderImages(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(ReorderDatasetImagesSchema))
        body: ReorderDatasetImagesDtoOutput,
    ): Promise<void> {
        return this.service.reorderImages(actor, personaId, id, body.ids);
    }

    @Patch(`:id/${images.path}/:imageId`)
    updateImage(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Param("imageId", ParseUUIDPipe) imageId: string,
        @Body(new ZodValidationPipe(UpdateDatasetImageSchema))
        body: UpdateDatasetImageDtoOutput,
    ): Promise<DatasetImageDto> {
        return this.service.updateImage(actor, personaId, id, imageId, body);
    }

    @Delete(`:id/${images.path}`)
    deleteImages(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(DeleteDatasetImagesSchema))
        body: DeleteDatasetImagesDtoOutput,
    ): Promise<void> {
        return this.service.deleteImages(actor, personaId, id, body.ids);
    }
}
