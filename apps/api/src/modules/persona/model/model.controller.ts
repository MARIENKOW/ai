import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
} from "@nestjs/common";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { PersonaModelService } from "@/modules/persona/model/model.service";
import { PersonaModelDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreatePersonaModelDtoOutput,
    CreatePersonaModelSchema,
    UpdatePersonaModelDtoOutput,
    UpdatePersonaModelSchema,
} from "@myorg/shared/form";

const { models } = ENDPOINT.personas;
const path = `${FULL_PATH_ENDPOINT.personas.path}/:personaId/${models.path}`;

/** Права проверяет сервис через персону: владелец — свои, SUPERADMIN — все */
@Auth("ADMIN")
@Controller(path)
export class PersonaModelController {
    constructor(private readonly service: PersonaModelService) {}

    @Get()
    getAll(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
    ): Promise<PersonaModelDto[]> {
        return this.service.getAll(actor, personaId);
    }

    @Get(":id")
    get(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<PersonaModelDto> {
        return this.service.get(actor, personaId, id);
    }

    @Post()
    create(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Body(new ZodValidationPipe(CreatePersonaModelSchema))
        body: CreatePersonaModelDtoOutput,
    ): Promise<PersonaModelDto> {
        return this.service.create(actor, personaId, body);
    }

    @Patch(":id")
    update(
        @CurrentActor() actor: AdminActor,
        @Param("personaId", ParseUUIDPipe) personaId: string,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdatePersonaModelSchema))
        body: UpdatePersonaModelDtoOutput,
    ): Promise<PersonaModelDto> {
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
