import { Prisma } from "@/generated/prisma";
import { mapImage } from "@/infrastructure/file/img/image.mapper";
import { PersonaDto } from "@myorg/shared/dto";
import { Appearance, AppearanceSchema } from "@myorg/shared/form";

export const personaInclude = {
    avatar: true,
    owner: { select: { id: true, email: true } },
    _count: {
        select: {
            // «Запас» не считаем — это не набор для обучения
            datasets: { where: { kind: "REGULAR" } },
            models: true,
        },
    },
} satisfies Prisma.PersonaInclude;

export type PersonaWithData = Prisma.PersonaGetPayload<{
    include: typeof personaInclude;
}>;

export const mapPersona = (
    persona: PersonaWithData,
    withOwner: boolean,
): PersonaDto => ({
    id: persona.id,
    name: persona.name,
    note: persona.note ?? null,
    appearance: parseAppearance(persona.appearance),
    avatar: persona.avatar ? mapImage(persona.avatar) : null,
    isCopy: persona.isCopy,
    owner: withOwner
        ? { id: persona.owner.id, email: persona.owner.email }
        : null,
    datasetCount: persona._count.datasets,
    modelCount: persona._count.models,
    createdAt: persona.createdAt.toISOString(),
    updatedAt: persona.updatedAt.toISOString(),
});

/** JSON из БД → паспорт; битые/старые данные не роняют ответ — просто null */
export const parseAppearance = (value: unknown): Appearance | null => {
    if (!value) return null;
    const parsed = AppearanceSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
};
