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
    toPurpose,
} from "@/modules/persona/model/model.mapper";
import {
    baseCapabilitiesFor,
    ModelPurpose,
    PersonaModelDto,
} from "@myorg/shared/dto";
import {
    CreatePersonaModelDtoInput,
    CreatePersonaModelDtoOutput,
    UpdatePersonaModelDtoOutput,
} from "@myorg/shared/form";
import { suggestTriggerWord } from "@myorg/shared/utils";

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
            triggerWord,
        }: CreatePersonaModelDtoOutput,
    ): Promise<PersonaModelDto> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        await this.assertBaseModel(baseModelId, purpose);
        if (datasetId) await this.assertDataset(personaId, datasetId);

        const model = await this.prisma.personaModel.create({
            data: {
                personaId,
                name,
                note: note || null,
                purpose,
                baseModelId,
                datasetId: datasetId ?? null,
                triggerWord: triggerWord || (await this.suggestFor(personaId)),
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
            baseModelId,
            datasetId,
            triggerWord,
            updatedAt,
        }: UpdatePersonaModelDtoOutput,
    ): Promise<PersonaModelDto> {
        const current = await this.find(actor, personaId, id);
        if (datasetId) await this.assertDataset(personaId, datasetId);

        // Сменили базовую модель или назначение — пара должна подходить друг другу
        const baseChanged =
            baseModelId !== undefined && baseModelId !== current.baseModelId;
        if (baseChanged || purpose !== undefined) {
            if (baseChanged && (await this.hasTrainedVersions(id))) {
                throw new ValidationException<CreatePersonaModelDtoInput>({
                    fields: {
                        baseModelId: ["form.personaModel.baseModel.locked"],
                    },
                });
            }
            await this.assertBaseModel(
                baseModelId ?? current.baseModelId,
                purpose ?? toPurpose(current.purpose),
            );
        }

        // Защита от одновременной правки — как у персоны и набора
        const { count } = await this.prisma.personaModel.updateMany({
            where: { id, updatedAt: new Date(updatedAt) },
            data: {
                ...(name !== undefined && { name }),
                ...(note !== undefined && { note: note || null }),
                ...(purpose !== undefined && { purpose }),
                ...(baseChanged && { baseModelId }),
                ...(datasetId !== undefined && { datasetId }),
                // Пустое — не меняем (стирать триггер-слово нельзя)
                ...(triggerWord && { triggerWord }),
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

    /**
     * Базовая модель: доступна (включена, запускается на железе, умеет обучение)
     * и подходит под назначение (фото — фото-модель, видео — видео-модель).
     */
    private async assertBaseModel(
        baseModelId: string,
        purpose: ModelPurpose,
    ): Promise<void> {
        const fail = (key: "unavailable" | "mismatch"): never => {
            throw new ValidationException<CreatePersonaModelDtoInput>({
                fields: { baseModelId: [`form.personaModel.baseModel.${key}`] },
            });
        };
        if (
            !(await this.aiModels.isAvailable(baseModelId, ["LORA_TRAINING"]))
        ) {
            fail("unavailable");
        }
        if (
            !(await this.aiModels.isAvailable(
                baseModelId,
                baseCapabilitiesFor(purpose),
            ))
        ) {
            fail("mismatch");
        }
    }

    /**
     * Есть ли у модели обученные версии LoRA. После первого обучения базовую модель
     * менять нельзя: LoRA работает только со своей моделью.
     * TODO(этап 4): проверять LoraVersion, когда появятся версии.
     */
    private hasTrainedVersions(id: string): Promise<boolean> {
        void id; // заготовка: версий LoRA ещё нет
        return Promise.resolve(false);
    }

    /** Триггер-слово по имени персоны (если не задали своё) */
    private async suggestFor(personaId: string): Promise<string> {
        const persona = await this.prisma.persona.findUniqueOrThrow({
            where: { id: personaId },
            select: { name: true },
        });
        return suggestTriggerWord(persona.name);
    }

    /** Набор должен принадлежать этой же персоне */
    private async assertDataset(
        personaId: string,
        datasetId: string,
    ): Promise<void> {
        const dataset = await this.prisma.personaDataset.findFirst({
            where: { id: datasetId, personaId, kind: "REGULAR" },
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
        // У записей до появления поля триггер-слова нет — придумываем и сохраняем один раз
        for (const m of models) {
            if (m.triggerWord) continue;
            m.triggerWord = suggestTriggerWord(m.persona.name);
            await this.prisma.personaModel.update({
                where: { id: m.id },
                data: { triggerWord: m.triggerWord },
            });
        }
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
