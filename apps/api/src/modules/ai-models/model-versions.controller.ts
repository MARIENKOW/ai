import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
    Query,
    BadRequestException,
} from "@nestjs/common";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { ModelVersionsService } from "@/modules/ai-models/model-versions.service";
import {
    AI_LOADER_SLOTS,
    AiLoaderSlot,
    ComfyFilesDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    SaveModelVersionDtoOutput,
    SaveModelVersionSchema,
} from "@myorg/shared/form";

const { path } = FULL_PATH_ENDPOINT.aiModels;
const { versions, versionFiles, versionMain } = ENDPOINT.aiModels;

/**
 * Версии весов моделей со слотами — в базе (SUPERADMIN). Сами версии приходят в карточке
 * модели (weights) — здесь правка, порядок (основная) и список файлов для слотов
 */
@Controller(path)
@Auth("SUPERADMIN")
export class ModelVersionsController {
    constructor(private readonly service: ModelVersionsService) {}

    /** Файлы папки ComfyUI для слота-загрузчика (model / clip / vae) */
    @Get(`:id/${versionFiles.path}`)
    files(
        @Param("id") id: string,
        @Query("slot") slot: string,
    ): Promise<ComfyFilesDto> {
        if (!AI_LOADER_SLOTS.includes(slot as AiLoaderSlot)) {
            throw new BadRequestException();
        }
        return this.service.files(id, slot as AiLoaderSlot);
    }

    @Post(`:id/${versions.path}`)
    create(
        @CurrentActor() actor: AdminActor,
        @Param("id") id: string,
        @Body(new ZodValidationPipe(SaveModelVersionSchema))
        body: SaveModelVersionDtoOutput,
    ): Promise<void> {
        return this.service.create(actor, id, body);
    }

    @Put(`:id/${versions.path}/:versionId`)
    update(
        @Param("id") id: string,
        @Param("versionId", ParseUUIDPipe) versionId: string,
        @Body(new ZodValidationPipe(SaveModelVersionSchema))
        body: SaveModelVersionDtoOutput,
    ): Promise<void> {
        return this.service.update(id, versionId, body);
    }

    /** Сделать основной (первой; по умолчанию в коде; её файлы — у пустых слотов других) */
    @Put(`:id/${versions.path}/:versionId/${versionMain.path}`)
    setMain(
        @Param("id") id: string,
        @Param("versionId", ParseUUIDPipe) versionId: string,
    ): Promise<void> {
        return this.service.setMain(id, versionId);
    }

    @Delete(`:id/${versions.path}/:versionId`)
    delete(
        @Param("id") id: string,
        @Param("versionId", ParseUUIDPipe) versionId: string,
    ): Promise<void> {
        return this.service.delete(id, versionId);
    }
}
