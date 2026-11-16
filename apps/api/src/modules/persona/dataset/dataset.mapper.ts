import { Prisma } from "@/generated/prisma";
import { mapImage } from "@/infrastructure/file/img/image.mapper";
import {
    DatasetImageDto,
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

export const mapDatasetImage = (
    image: DatasetImageWithFiles,
): DatasetImageDto => ({
    id: image.id,
    original: mapImage(image.original),
    train: image.train ? mapImage(image.train) : null,
    caption: image.caption ?? "",
    source: image.source,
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
