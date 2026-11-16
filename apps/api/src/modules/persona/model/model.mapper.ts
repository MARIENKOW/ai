import { Prisma } from "@/generated/prisma";
import { PersonaModelBaseDto, PersonaModelDto } from "@myorg/shared/dto";

export const personaModelInclude = {
    dataset: { select: { id: true, name: true } },
} satisfies Prisma.PersonaModelInclude;

export type PersonaModelWithDataset = Prisma.PersonaModelGetPayload<{
    include: typeof personaModelInclude;
}>;

export const mapPersonaModel = (
    model: PersonaModelWithDataset,
    baseModel: PersonaModelBaseDto,
): PersonaModelDto => ({
    id: model.id,
    personaId: model.personaId,
    name: model.name,
    note: model.note ?? null,
    purpose: model.purpose,
    baseModel,
    dataset: model.dataset
        ? { id: model.dataset.id, name: model.dataset.name }
        : null,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
});
