import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
} from "@nestjs/common";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { ModelLorasService } from "@/modules/ai-models/model-loras.service";
import { ModelLoraDto, ModelLoraFilesDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    SaveModelLoraDtoOutput,
    SaveModelLoraSchema,
} from "@myorg/shared/form";

const { path } = FULL_PATH_ENDPOINT.aiModels;
const { loras, loraFiles } = ENDPOINT.aiModels;

/** Загруженные LoRA семейства модели: видят все админы, меняет SUPERADMIN */
@Controller(path)
export class ModelLorasController {
    constructor(private readonly service: ModelLorasService) {}

    @Get(`:id/${loras.path}`)
    @Auth("ADMIN")
    list(@Param("id") id: string): Promise<ModelLoraDto[]> {
        return this.service.list(id);
    }

    /** Файлы в папках LoRA ComfyUI — для выбора при добавлении */
    @Get(`:id/${loraFiles.path}`)
    @Auth("SUPERADMIN")
    files(@Param("id") id: string): Promise<ModelLoraFilesDto> {
        return this.service.files(id);
    }

    @Post(`:id/${loras.path}`)
    @Auth("SUPERADMIN")
    create(
        @CurrentActor() actor: AdminActor,
        @Param("id") id: string,
        @Body(new ZodValidationPipe(SaveModelLoraSchema))
        body: SaveModelLoraDtoOutput,
    ): Promise<ModelLoraDto> {
        return this.service.create(actor, id, body);
    }

    @Put(`:id/${loras.path}/:loraId`)
    @Auth("SUPERADMIN")
    update(
        @Param("id") id: string,
        @Param("loraId", ParseUUIDPipe) loraId: string,
        @Body(new ZodValidationPipe(SaveModelLoraSchema))
        body: SaveModelLoraDtoOutput,
    ): Promise<ModelLoraDto> {
        return this.service.update(id, loraId, body);
    }

    /** Удаляет только описание — файл в ComfyUI остаётся */
    @Delete(`:id/${loras.path}/:loraId`)
    @Auth("SUPERADMIN")
    delete(
        @Param("id") id: string,
        @Param("loraId", ParseUUIDPipe) loraId: string,
    ): Promise<void> {
        return this.service.delete(id, loraId);
    }
}
