import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
} from "@nestjs/common";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { LoraService } from "@/modules/persona/lora/lora.service";
import { LoraPicksService } from "@/modules/ai-models/lora-picks.service";
import {
    AI_CAPABILITIES,
    AiCapability,
    LoraDto,
    LoraOptionDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreateLoraDtoOutput,
    CreateLoraSchema,
    UpdateLoraDtoOutput,
    UpdateLoraSchema,
} from "@myorg/shared/form";

const { loras, loraStop, loraOptions } = ENDPOINT.personas;
const path = `${FULL_PATH_ENDPOINT.personas.path}/:personaId/${loras.path}`;

/** LoRA персоны. Права — через персону: владелец — свои, SUPERADMIN — все */
@Auth("ADMIN")
@Controller(path)
export class LoraController {
    constructor(
        private readonly service: LoraService,
        private readonly picks: LoraPicksService,
    ) {}

    /**
     * LoRA для выбора в генерации / «Дополнить»: загруженные семейства модели + обученные
     * этой персоны (одинаковым видом). Раньше «:id» — иначе «options» приняли бы за id
     */
    @Get(loraOptions.path)
    options(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Query("modelId") modelId: string,
        @Query("capability") capability: string,
    ): Promise<LoraOptionDto[]> {
        if (!modelId || !AI_CAPABILITIES.includes(capability as AiCapability)) {
            throw new BadRequestException();
        }
        return this.picks.options(
            actor,
            personaId,
            modelId,
            capability as AiCapability,
        );
    }

    @Get()
    getAll(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
    ): Promise<LoraDto[]> {
        return this.service.getAll(actor, personaId);
    }

    @Get(":id")
    get(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<LoraDto> {
        return this.service.get(actor, personaId, id);
    }

    /** «Обучить LoRA» — запись и сразу задача «Обучение LoRA» */
    @Post()
    create(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Body(new ZodValidationPipe(CreateLoraSchema))
        body: CreateLoraDtoOutput,
    ): Promise<LoraDto> {
        return this.service.create(actor, personaId, body);
    }

    /** «Остановить» — мягко в AI-Toolkit, LoRA сразу «остановлена» */
    @Post(`:id/${loraStop.path}`)
    stop(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<LoraDto> {
        return this.service.stop(actor, personaId, id);
    }

    @Patch(":id")
    update(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdateLoraSchema))
        body: UpdateLoraDtoOutput,
    ): Promise<LoraDto> {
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
}
