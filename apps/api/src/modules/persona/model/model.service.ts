import {
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { ValidationException } from "@/common/exception/validation.exception";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { AdminActor } from "@/modules/auth/auth.type";
import {
    assertPersonaAccess,
    personaAccessWhere,
} from "@/modules/persona/persona.access";
import {
    mapPersonaModel,
    personaModelInclude,
    PersonaModelWithDataset,
} from "@/modules/persona/model/model.mapper";
import { PersonaModelDto } from "@myorg/shared/dto";
import {
    CreatePersonaModelDtoInput,
    CreatePersonaModelDtoOutput,
    UpdatePersonaModelDtoOutput,
} from "@myorg/shared/form";

/** Модель персоны — это будущая LoRA, поэтому базовая модель должна уметь обучение */
const BASE_CAPABILITY = "LORA_TRAINING";

@Injectable()
export class PersonaModelService {
    constructor(
        private prisma: PrismaService,
        private aiModels: AiModelsService,
    ) {}

    async getAll(
        actor: AdminActor,
        personaId: string,
    ): Promise<PersonaModelDto[]> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        const models = await this.prisma.personaModel.findMany({
            where: { personaId },
            include: personaModelInclude,
            orderBy: { createdAt: "asc" },
        });
        return this.mapMany(models);
    }

    async get(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<PersonaModelDto> {
        const [dto] = await this.mapMany([
            await this.find(actor, personaId, id),
        ]);
        return dto;
    }

    async create(
        actor: AdminActor,
        personaId: string,
        {
            name,
            note,
            purpose,
            baseModelId,
            datasetId,
        }: CreatePersonaModelDtoOutput,
    ): Promise<PersonaModelDto> {
        await assertPersonaAccess(this.prisma, actor, personaId);

        if (!(await this.aiModels.isAvailable(baseModelId, BASE_CAPABILITY))) {
            throw new ValidationException<CreatePersonaModelDtoInput>({
                fields: {
                    baseModelId: ["form.personaModel.baseModel.unavailable"],
                },
            });
        }
        if (datasetId) await this.assertDataset(personaId, datasetId);

        const model = await this.prisma.personaModel.create({
            data: {
                personaId,
                name,
                note: note || null,
                purpose,
                baseModelId,
                datasetId: datasetId ?? null,
            },
            include: personaModelInclude,
        });
        const [dto] = await this.mapMany([model]);
        return dto;
    }

    async update(
        actor: AdminActor,
        personaId: string,
        id: string,
        {
            name,
            note,
            purpose,
            datasetId,
            updatedAt,
        }: UpdatePersonaModelDtoOutput,
    ): Promise<PersonaModelDto> {
        await this.find(actor, personaId, id);
        if (datasetId) await this.assertDataset(personaId, datasetId);

        // Защита от одновременной правки — как у персоны и набора
        const { count } = await this.prisma.personaModel.updateMany({
            where: { id, updatedAt: new Date(updatedAt) },
            data: {
                ...(name !== undefined && { name }),
                ...(note !== undefined && { note: note || null }),
                ...(purpose !== undefined && { purpose }),
                ...(datasetId !== undefined && { datasetId }),
            },
        });
        if (count === 0) throw new ConflictException("personaModel.conflict");

        return this.get(actor, personaId, id);
    }

    /** Файлов у модели пока нет; чистка LoRA появится на этапе обучения */
    async delete(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<void> {
        await this.find(actor, personaId, id);
        await this.prisma.personaModel.delete({ where: { id } });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private async find(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<PersonaModelWithDataset> {
        const model = await this.prisma.personaModel.findFirst({
            where: { id, persona: personaAccessWhere(actor, personaId) },
            include: personaModelInclude,
        });
        if (!model) throw new NotFoundException();
        return model;
    }

    /** Набор должен принадлежать этой же персоне */
    private async assertDataset(
        personaId: string,
        datasetId: string,
    ): Promise<void> {
        const dataset = await this.prisma.personaDataset.findFirst({
            where: { id: datasetId, personaId },
            select: { id: true },
        });
        if (!dataset) {
            throw new ValidationException<CreatePersonaModelDtoInput>({
                fields: { datasetId: ["form.personaModel.dataset.notFound"] },
            });
        }
    }

    private async mapMany(
        models: PersonaModelWithDataset[],
    ): Promise<PersonaModelDto[]> {
        const bases = await this.aiModels.resolve(
            models.map((m) => m.baseModelId),
        );
        return models.map((m) =>
            mapPersonaModel(m, {
                id: m.baseModelId,
                ...(bases.get(m.baseModelId) ?? {
                    name: m.baseModelId,
                    available: false,
                }),
            }),
        );
    }
}
