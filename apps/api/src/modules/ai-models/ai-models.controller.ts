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
import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { AdminActor } from "@/modules/auth/auth.type";
import {
    AiEngineStatusDto,
    AiTrainerStatusDto,
    AiModelParamsDto,
    AiModelsOverviewDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    SetDefaultAiModelDtoOutput,
    SetDefaultAiModelSchema,
    ToggleAiModelDtoOutput,
    ToggleAiModelSchema,
    UpdateAiModelParamsDtoOutput,
    UpdateAiModelParamsSchema,
    UpdateMyAiModelParamsDtoOutput,
    UpdateMyAiModelParamsSchema,
} from "@myorg/shared/form";

const { path } = FULL_PATH_ENDPOINT.aiModels;
const { all, enabled, defaults, engine, trainer, params, mine } =
    ENDPOINT.aiModels;

@Controller(path)
export class AiModelsController {
    constructor(
        private readonly service: AiModelsService,
        private readonly params: AiModelParamsService,
    ) {}

    /** Включённые модели; ?capability=A,B — умеют все; ?files=1 — и какие версии весов скачаны */
    @Get()
    @Auth("ADMIN")
    getAvailable(
        @Query("capability") capability?: string,
        @Query("files") files?: string,
    ): Promise<AiModelsOverviewDto> {
        return this.service.getAvailable(capability, files === "1");
    }

    /** Состояние движка генерации (ComfyUI) */
    @Get(engine.path)
    @Auth("SUPERADMIN")
    getEngine(): Promise<AiEngineStatusDto> {
        return this.service.engineStatus();
    }

    /** Состояние программы обучения LoRA (AI-Toolkit) */
    @Get(trainer.path)
    @Auth("SUPERADMIN")
    getTrainer(): Promise<AiTrainerStatusDto> {
        return this.service.trainerStatus();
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

    /** Все уровни значений настроек модели (для страницы модели) — SUPERADMIN */
    @Get(`:id/${params.path}`)
    @Auth("SUPERADMIN")
    getParams(
        @Param("id") id: string,
        @CurrentActor() actor: AdminActor,
        /** Настройки какой версии весов (у каждой свои); нет — выбранной по умолчанию */
        @Query("weights") weights?: string,
    ): Promise<AiModelParamsDto> {
        return this.params.get(id, actor.admin.id, weights || undefined);
    }

    /** «По умолчанию» и замки — SUPERADMIN */
    @Put(`:id/${params.path}`)
    @Auth("SUPERADMIN")
    setParams(
        @Param("id") id: string,
        @CurrentActor() actor: AdminActor,
        @Body(new ZodValidationPipe(UpdateAiModelParamsSchema))
        body: UpdateAiModelParamsDtoOutput,
    ): Promise<AiModelParamsDto> {
        return this.params.setDefaults(id, actor.admin.id, body);
    }

    /** Мои значения настроек модели (и что пойдёт в запуск) */
    @Get(`:id/${mine.path}`)
    @Auth("ADMIN")
    getMine(
        @Param("id") id: string,
        @CurrentActor() actor: AdminActor,
        /** Настройки какой версии весов; нет — моей выбранной */
        @Query("weights") weights?: string,
    ): Promise<AiModelParamsDto> {
        return this.params.get(id, actor.admin.id, weights || undefined);
    }

    @Put(`:id/${mine.path}`)
    @Auth("ADMIN")
    setMine(
        @Param("id") id: string,
        @CurrentActor() actor: AdminActor,
        @Body(new ZodValidationPipe(UpdateMyAiModelParamsSchema))
        body: UpdateMyAiModelParamsDtoOutput,
    ): Promise<AiModelParamsDto> {
        return this.params.setMine(id, actor.admin.id, body);
    }

    @Delete(`${defaults.path}/:capability`)
    @Auth("SUPERADMIN")
    clearDefault(
        @Param("capability") capability: string,
    ): Promise<AiModelsOverviewDto> {
        return this.service.clearDefault(capability);
    }
}
