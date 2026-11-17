import { Prisma } from "@/generated/prisma";
import { mapImage } from "@/infrastructure/file/img/image.mapper";
import {
    DatasetImageCaptionMetaDto,
    DatasetImageDto,
    DatasetImageGenerationDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
} from "@myorg/shared/dto";

export const datasetImageInclude = {
    original: true,
    train: true,
} satisfies Prisma.DatasetImageInclude;

export type DatasetImageWithFiles = Prisma.DatasetImageGetPayload<{
    include: typeof datasetImageInclude;
}>;

export const datasetInclude = {
    _count: { select: { images: true } },
    images: {
        include: datasetImageInclude,
        orderBy: { position: "asc" },
        take: 1,
    },
} satisfies Prisma.PersonaDatasetInclude;

export type DatasetWithCover = Prisma.PersonaDatasetGetPayload<{
    include: typeof datasetInclude;
}>;

/** JSON параметров генерации из БД; старое/битое — null, ответ не падает */
const parseGeneration = (value: unknown): DatasetImageGenerationDto | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }
    const g = value as Partial<DatasetImageGenerationDto>;
    if (typeof g.prompt !== "string" || typeof g.modelId !== "string") {
        return null;
    }
    return {
        prompt: g.prompt,
        fullPrompt: typeof g.fullPrompt === "string" ? g.fullPrompt : g.prompt,
        negativePrompt:
            typeof g.negativePrompt === "string" ? g.negativePrompt : null,
        modelId: g.modelId,
        seed: Number(g.seed) || 0,
        width: Number(g.width) || 0,
        height: Number(g.height) || 0,
        steps: typeof g.steps === "number" ? g.steps : null,
        taskId: typeof g.taskId === "string" ? g.taskId : "",
        referenceIds: Array.isArray(g.referenceIds)
            ? g.referenceIds.filter(
                  (id): id is string => typeof id === "string",
              )
            : [],
    };
};

/** captionMeta из БД → DTO (старое/битое — null) */
const parseCaptionMeta = (
    value: Prisma.JsonValue | null,
): DatasetImageCaptionMetaDto | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }
    const m = value as Record<string, unknown>;
    if (typeof m.modelId !== "string" || typeof m.at !== "string") return null;
    return {
        modelId: m.modelId,
        mode: m.mode === "prompt" ? "prompt" : "caption",
        taskId: typeof m.taskId === "string" ? m.taskId : "",
        at: m.at,
    };
};

export const mapDatasetImage = (
    image: DatasetImageWithFiles,
): DatasetImageDto => ({
    id: image.id,
    original: mapImage(image.original),
    train: image.train ? mapImage(image.train) : null,
    caption: image.caption ?? "",
    captionMeta: parseCaptionMeta(image.captionMeta),
    source: image.source,
    generation: parseGeneration(image.generation),
    similarity: image.similarity ?? null,
    position: image.position,
    createdAt: image.createdAt.toISOString(),
});

export const mapDataset = (dataset: DatasetWithCover): PersonaDatasetDto => {
    const first = dataset.images[0];
    return {
        id: dataset.id,
        personaId: dataset.personaId,
        kind: dataset.kind,
        name: dataset.name,
        note: dataset.note ?? null,
        imageCount: dataset._count.images,
        // Для карточки берём лёгкую копию, если она есть
        cover: first ? mapImage(first.train ?? first.original) : null,
        createdAt: dataset.createdAt.toISOString(),
        updatedAt: dataset.updatedAt.toISOString(),
    };
};

export const mapDatasetDetails = (
    dataset: DatasetWithCover,
    images: DatasetImageWithFiles[],
): PersonaDatasetDetailsDto => ({
    ...mapDataset(dataset),
    images: images.map(mapDatasetImage),
});
