import { Prisma } from "@/generated/prisma";
import {
    ModelPurpose,
    PersonaModelBaseDto,
    PersonaModelDto,
} from "@myorg/shared/dto";

export const personaModelInclude = {
    dataset: { select: { id: true, name: true } },
    persona: { select: { name: true } },
} satisfies Prisma.PersonaModelInclude;

export type PersonaModelWithDataset = Prisma.PersonaModelGetPayload<{
    include: typeof personaModelInclude;
}>;

/** В enum БД остался неиспользуемый OTHER — считаем его фото */
export const toPurpose = (value: string): ModelPurpose =>
    value === "VIDEO" ? "VIDEO" : "PHOTO";

export const mapPersonaModel = (
    model: PersonaModelWithDataset,
    baseModel: PersonaModelBaseDto,
): PersonaModelDto => ({
    id: model.id,
    personaId: model.personaId,
    name: model.name,
    note: model.note ?? null,
    purpose: toPurpose(model.purpose),
    triggerWord: model.triggerWord ?? "",
    baseModel,
    dataset: model.dataset
        ? { id: model.dataset.id, name: model.dataset.name }
        : null,
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
});
