import {
    Body,
    Controller,
    DefaultValuePipe,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { ZodValidationPipe } from "@/common/pipe/zod-validation";
import { AvatarValidationPipe } from "@/infrastructure/file/img/pipes/avatar.pipe";
import { AdminActor } from "@/modules/auth/auth.type";
import { Auth, CurrentActor } from "@/modules/auth/decorators/auth.decorator";
import { PersonaService } from "@/modules/persona/persona.service";
import { PERSONA_LIST_MAX_LIMIT } from "@/modules/persona/persona.config";
import { ImageDto, PagedResult, PersonaDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreatePersonaDtoOutput,
    CreatePersonaSchema,
    PersonaAvatarFromDatasetDtoOutput,
    PersonaAvatarFromDatasetSchema,
    UpdatePersonaAppearanceDtoOutput,
    UpdatePersonaAppearanceSchema,
    UpdatePersonaDtoOutput,
    UpdatePersonaSchema,
} from "@myorg/shared/form";

const { path } = FULL_PATH_ENDPOINT.personas;
const { avatar, appearance } = ENDPOINT.personas;

/** Права проверяет сервис: владелец — свои, SUPERADMIN — все */
@Auth("ADMIN")
@Controller(path)
export class PersonaController {
    constructor(private readonly service: PersonaService) {}

    @Get()
    getAll(
        @CurrentActor() actor: AdminActor,
        @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query("limit", new DefaultValuePipe(12), ParseIntPipe) limit: number,
        @Query("order", new DefaultValuePipe("desc")) order: string,
        @Query("sortBy", new DefaultValuePipe("createdAt")) sortBy: string,
        @Query("query", new DefaultValuePipe("")) query: string,
        @Query("ownerId", new ParseUUIDPipe({ optional: true }))
        ownerId?: string,
    ): Promise<PagedResult<PersonaDto>> {
        return this.service.getAll(actor, {
            page: Math.max(page, 1),
            limit: Math.min(Math.max(limit, 1), PERSONA_LIST_MAX_LIMIT),
            order,
            sortBy,
            query,
            ownerId,
        });
    }

    @Get(":id")
    get(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<PersonaDto> {
        return this.service.get(actor, id);
    }

    @Post()
    create(
        @CurrentActor() actor: AdminActor,
        @Body(new ZodValidationPipe(CreatePersonaSchema))
        body: CreatePersonaDtoOutput,
    ): Promise<PersonaDto> {
        return this.service.create(actor, body);
    }

    @Patch(":id")
    update(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdatePersonaSchema))
        body: UpdatePersonaDtoOutput,
    ): Promise<PersonaDto> {
        return this.service.update(actor, id, body);
    }

    @Patch(`:id/${appearance.path}`)
    updateAppearance(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdatePersonaAppearanceSchema))
        body: UpdatePersonaAppearanceDtoOutput,
    ): Promise<PersonaDto> {
        return this.service.updateAppearance(actor, id, body);
    }

    @Delete(":id")
    delete(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<void> {
        return this.service.delete(actor, id);
    }

    @Post(`:id/${avatar.path}`)
    @UseInterceptors(FileInterceptor("image", { storage: memoryStorage() }))
    changeAvatar(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
        @UploadedFile(new AvatarValidationPipe()) file: Express.Multer.File,
    ): Promise<ImageDto> {
        return this.service.changeAvatar(actor, id, file);
    }

    @Post(`:id/${avatar.path}/${avatar.fromDataset.path}`)
    avatarFromDataset(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(PersonaAvatarFromDatasetSchema))
        body: PersonaAvatarFromDatasetDtoOutput,
    ): Promise<ImageDto> {
        return this.service.avatarFromDataset(actor, id, body.datasetImageId);
    }

    @Delete(`:id/${avatar.path}`)
    deleteAvatar(
        @CurrentActor() actor: AdminActor,
        @Param("id", ParseUUIDPipe) id: string,
    ): Promise<void> {
        return this.service.deleteAvatar(actor, id);
    }
}
