import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Put,
    Query,
} from "@nestjs/common";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { Auth } from "@/modules/auth/decorators/auth.decorator";
import { AiEngineStatusDto, AiModelsOverviewDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    SetDefaultAiModelDtoOutput,
    SetDefaultAiModelSchema,
    ToggleAiModelDtoOutput,
    ToggleAiModelSchema,
} from "@myorg/shared/form";

const { path } = FULL_PATH_ENDPOINT.aiModels;
const { all, enabled, defaults, engine } = ENDPOINT.aiModels;

@Controller(path)
export class AiModelsController {
    constructor(private readonly service: AiModelsService) {}

    /** Доступные модели (включены и запускаются на этом железе); ?capability=A,B — умеют все */
    @Get()
    @Auth("ADMIN")
    getAvailable(
        @Query("capability") capability?: string,
    ): Promise<AiModelsOverviewDto> {
        return this.service.getAvailable(capability);
    }

    /** Состояние движка генерации (ComfyUI) */
    @Get(engine.path)
    @Auth("SUPERADMIN")
    getEngine(): Promise<AiEngineStatusDto> {
        return this.service.engineStatus();
    }

    @Get(all.path)
    @Auth("SUPERADMIN")
    getAll(): Promise<AiModelsOverviewDto> {
        return this.service.getAll();
    }

    @Patch(`:id/${enabled.path}`)
    @Auth("SUPERADMIN")
    setEnabled(
        @Param("id") id: string,
        @Body(new ZodValidationPipe(ToggleAiModelSchema))
        body: ToggleAiModelDtoOutput,
    ): Promise<AiModelsOverviewDto> {
        return this.service.setEnabled(id, body.enabled);
    }

    @Put(`${defaults.path}/:capability`)
    @Auth("SUPERADMIN")
    setDefault(
        @Param("capability") capability: string,
        @Body(new ZodValidationPipe(SetDefaultAiModelSchema))
        body: SetDefaultAiModelDtoOutput,
    ): Promise<AiModelsOverviewDto> {
        return this.service.setDefault(capability, body.modelId);
    }

    @Delete(`${defaults.path}/:capability`)
    @Auth("SUPERADMIN")
    clearDefault(
        @Param("capability") capability: string,
    ): Promise<AiModelsOverviewDto> {
        return this.service.clearDefault(capability);
    }
}
