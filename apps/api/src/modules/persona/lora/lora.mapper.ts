import { Prisma } from "@/generated/prisma";
import { mapImage } from "@/infrastructure/file/img/image.mapper";
import {
    LoraBaseModelDto,
    LoraDto,
    LoraImageDto,
    LoraTrainerStateDto,
} from "@myorg/shared/dto";

export const loraInclude = {
    dataset: { select: { id: true, name: true } },
    checkpoints: { orderBy: { step: "asc" } },
    samples: {
        orderBy: [{ step: "asc" }, { promptIndex: "asc" }],
        include: { image: true },
    },
} satisfies Prisma.LoraInclude;

export type LoraWithData = Prisma.LoraGetPayload<{
    include: typeof loraInclude;
}>;

const asObject = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};

const asStrings = (value: unknown): string[] =>
    Array.isArray(value)
        ? value.filter((v): v is string => typeof v === "string")
        : [];

/** Снимок набора из JSON: [{ imageId, caption }] (битые записи пропускаем) */
export const asLoraImages = (value: unknown): LoraImageDto[] =>
    Array.isArray(value)
        ? value.flatMap((v) => {
              const o = asObject(v);
              return typeof o.imageId === "string"
                  ? [
                        {
                            imageId: o.imageId,
                            caption:
                                typeof o.caption === "string" ? o.caption : "",
                        },
                    ]
                  : [];
          })
        : [];

export const mapLora = (
    l: LoraWithData,
    baseModel: LoraBaseModelDto,
    live: LoraTrainerStateDto | null = null,
): LoraDto => ({
    id: l.id,
    personaId: l.personaId,
    name: l.name,
    note: l.note,
    status: l.status,
    baseModel,
    triggerWord: l.triggerWord,
    trainer: l.trainer,
    dataset: l.dataset ? { id: l.dataset.id, name: l.dataset.name } : null,
    datasetName: l.datasetName,
    imageCount: l.imageCount,
    images: asLoraImages(l.images),
    config: asObject(l.config),
    samplePrompts: asStrings(l.samplePrompts),
    taskId: l.taskId,
    totalSteps: l.totalSteps,
    lastStep: l.lastStep,
    error: l.error,
    errorData: l.errorData ? asObject(l.errorData) : null,
    live: l.status === "TRAINING" ? live : null,
    selectedStep: l.selectedStep,
    strength: l.strength,
    checkpoints: l.checkpoints.map((c) => ({
        step: c.step,
        file: c.file,
        size: c.size,
    })),
    samples: l.samples.map((s) => ({
        step: s.step,
        promptIndex: s.promptIndex,
        image: mapImage(s.image),
    })),
    createdAt: l.createdAt.toISOString(),
    finishedAt: l.finishedAt?.toISOString() ?? null,
    updatedAt: l.updatedAt.toISOString(),
});
