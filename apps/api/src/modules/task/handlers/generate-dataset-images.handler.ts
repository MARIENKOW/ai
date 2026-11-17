import sharp from "sharp";
import { randomInt } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@/generated/prisma";
import { ComfyUiLostError } from "@/infrastructure/comfyui/comfyui.error";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import {
    ComfyRunOptions,
    ComfyRunResult,
} from "@/infrastructure/comfyui/comfyui.types";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import {
    boundValues,
    buildWorkflow,
} from "@/modules/ai-models/registry/workflow";
import {
    addDatasetImages,
    bufferAsUpload,
} from "@/modules/persona/dataset/dataset.storage";
import { parseAppearance } from "@/modules/persona/persona.mapper";
import {
    TaskCancelledError,
    TaskContext,
    TaskError,
    TaskHandler,
} from "@/modules/task/task.types";
import {
    assertComfyOnline,
    connectionStage,
    toComfyTaskError,
    uploadDatasetImage,
    waitComfyOnline,
} from "@/modules/task/handlers/comfy.task";
import { DatasetImageGenerationDto } from "@myorg/shared/dto";
import {
    DATASET_MAX_IMAGES,
    GENERATE_SIZES,
    GenerateDatasetImagesTaskParams,
    GenerateDatasetImagesTaskParamsSchema,
} from "@myorg/shared/form";
import { buildAppearancePrompt } from "@myorg/shared/utils";

/** Что задача отдаёт в result (по ходу и в конце) — по нему фронт обновляет набор */
export interface GenerateDatasetImagesResult {
    datasetId: string;
    /** id готовых фото набора, по порядку плиток */
    imageIds: string[];
    /** Номер плитки (0..count-1) → id фото */
    items: Record<number, string>;
    /** Фото, отправленное в ComfyUI, — чтобы после перезапуска API забрать его, а не делать заново */
    pending?: { index: number; seed: number; promptId: string };
}

/** result из БД → наш тип (старое/битое — null) */
const asResult = (value: unknown): GenerateDatasetImagesResult | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }
    const r = value as Partial<GenerateDatasetImagesResult>;
    return {
        datasetId: typeof r.datasetId === "string" ? r.datasetId : "",
        imageIds: Array.isArray(r.imageIds) ? r.imageIds : [],
        items: r.items && typeof r.items === "object" ? r.items : {},
        pending:
            r.pending && typeof r.pending.promptId === "string"
                ? r.pending
                : undefined,
    };
};

/** Ширина и высота готовой картинки (не вышло — null, возьмём размер из параметров) */
const imageSize = async (
    buffer: Buffer,
): Promise<{ width: number; height: number } | null> => {
    try {
        const { width, height } = await sharp(buffer).metadata();
        return width && height ? { width, height } : null;
    } catch {
        return null;
    }
};

/** seed ComfyUI — до 2^53, но для читаемости и совместимости хватит 2^31 */
const SEED_MAX = 2 ** 31 - 1;

/**
 * «Сгенерировать» в набор: фото по одному (свой seed, своя плитка, своя отмена),
 * каждое готовое — сразу в набор с пометкой GENERATED. Готовые остаются при отмене и ошибке.
 */
@Injectable()
export class GenerateDatasetImagesHandler implements TaskHandler<
    GenerateDatasetImagesTaskParams,
    GenerateDatasetImagesResult
> {
    readonly type = "GENERATE_DATASET_IMAGES" as const;
    readonly paramsSchema = GenerateDatasetImagesTaskParamsSchema;

    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private comfy: ComfyUiService,
        private aiModels: AiModelsService,
    ) {}

    /** Продолжается после падения API: забирает фото, которое ComfyUI успел сделать */
    readonly resumable = true;

    /** ComfyUI закрыт — задачу не создаём (форма, «Повторить», «Доделать» скажут сразу) */
    assertCanStart(): Promise<void> {
        return assertComfyOnline(this.comfy);
    }

    /** «Доделать N» — только несделанные фото (готовые и отменённые крестиком не повторяем) */
    retryParams(
        params: GenerateDatasetImagesTaskParams,
        result: unknown,
        skipItems: number[],
    ): GenerateDatasetImagesTaskParams | null {
        const done = Object.keys(asResult(result)?.items ?? {}).length;
        const skipped = new Set(skipItems).size;
        const missing = params.count - done - skipped;
        return missing > 0 ? { ...params, count: missing } : null;
    }

    async run(
        ctx: TaskContext<GenerateDatasetImagesTaskParams>,
    ): Promise<GenerateDatasetImagesResult> {
        const { params, signal, progress } = ctx;
        const previous = ctx.resumed ? asResult(ctx.previousResult) : null;
        progress({
            progress: 0,
            stage: previous ? "tasks.stage.resuming" : "tasks.stage.checking",
        });

        // «Дополнить»: новые фото той же персоны по её фото (модель правки по фото)
        const augment = (params.referenceIds?.length ?? 0) > 0;
        const model = await this.checkModel(params.modelId, augment);
        await waitComfyOnline(this.comfy, ctx);
        const fullPrompt = await this.composePrompt(ctx, model);
        // Референсы загружаем в ComfyUI один раз на запуск (после перезапуска API — снова)
        const references = augment
            ? await this.uploadReferences(params.referenceIds ?? [], ctx)
            : [];
        const { width, height } = GENERATE_SIZES[params.size];
        const steps = this.defaultSteps(model);
        // Негатив — только если модель его учитывает; иначе в воркфлоу остаётся значение из файла
        const negativePrompt =
            model.workflow?.supportsNegative && params.negativePrompt?.trim()
                ? params.negativePrompt.trim()
                : null;

        // Продолжение: готовые фото уже в наборе — их не трогаем
        const result: GenerateDatasetImagesResult = {
            datasetId: params.datasetId,
            imageIds: [...(previous?.imageIds ?? [])],
            items: { ...(previous?.items ?? {}) },
        };
        const pending = previous?.pending ?? null;
        const total = params.count;
        const percent = (index: number, fraction: number) =>
            Math.min(99, Math.round(((index + fraction) / total) * 100));

        for (let index = 0; index < total; index++) {
            if (signal.aborted) break;
            if (result.items[index] || ctx.isSkipped(index)) continue;
            await this.assertRoom(params.datasetId);

            const stageParams = { current: index + 1, total };
            progress({
                progress: percent(index, 0),
                stage: "tasks.stage.generating",
                stageParams,
            });

            // Фото, которое шло до падения API: тот же seed, и сперва — забрать у ComfyUI готовое
            const resumeFrom = pending?.index === index ? pending : null;
            const seed = resumeFrom?.seed ?? randomInt(0, SEED_MAX);

            // Своя отмена для плитки: крестик прерывает только её
            const item = new AbortController();
            const unsubscribe = ctx.onSkip((i) => i === index && item.abort());
            const options: ComfyRunOptions = {
                signal: AbortSignal.any([signal, item.signal]),
                onQueued: (promptId) =>
                    void ctx.saveResult({
                        ...result,
                        pending: { index, seed, promptId },
                    }),
                onProgress: (p) => {
                    if (p.max <= 0) return;
                    progress({
                        progress: percent(index, p.value / p.max),
                        stage: "tasks.stage.generatingStep",
                        stageParams: {
                            ...stageParams,
                            step: p.value,
                            steps: p.max,
                        },
                    });
                },
                // ComfyUI пропал — сразу видно «попытка N из M через …», вернулся — дальше
                onConnection: (connection) =>
                    progress(
                        connectionStage(connection, percent(index, 0), {
                            stage: "tasks.stage.generating",
                            stageParams,
                        }),
                    ),
                onProbe: ctx.onProbe,
            };

            let buffer: Buffer;
            try {
                let run: ComfyRunResult | null = null;
                if (resumeFrom?.promptId) {
                    try {
                        run = await this.comfy.resume(
                            resumeFrom.promptId,
                            options,
                        );
                    } catch (error) {
                        // ComfyUI тоже перезапускали — задания нет, делаем заново с тем же seed
                        if (!(error instanceof ComfyUiLostError)) throw error;
                    }
                }
                run ??= await this.comfy.run(
                    buildWorkflow(
                        model,
                        // У моделей правки нет размера (как у референса) — подставляем только привязанное
                        boundValues(model, {
                            prompt: fullPrompt,
                            ...(negativePrompt && { negativePrompt }),
                            width,
                            height,
                            seed,
                            batchSize: 1,
                        }),
                        references,
                    ),
                    options,
                );
                if (run.images.length === 0) {
                    throw new TaskError("tasks.error.noImages", {
                        details: { promptId: run.promptId },
                    });
                }
                buffer = await this.comfy.downloadImage(run.images[0], signal);
            } catch (error) {
                if (signal.aborted) break; // «Отменить всё» — готовые остаются
                if (ctx.isSkipped(index)) continue; // крестик на этой плитке
                throw toComfyTaskError(this.comfy, error);
            } finally {
                unsubscribe();
            }

            // У «Дополнить» размер задаёт модель (как у референса) — берём из готового фото
            const size = augment ? await imageSize(buffer) : null;
            const generation: DatasetImageGenerationDto = {
                prompt: params.prompt,
                fullPrompt,
                negativePrompt,
                modelId: model.id,
                seed,
                width: size?.width ?? width,
                height: size?.height ?? height,
                steps,
                taskId: ctx.taskId,
                referenceIds: params.referenceIds ?? [],
            };
            const kind = augment ? "augmented" : "generated";
            const [saved] = await addDatasetImages(
                this.prisma,
                this.image,
                params.datasetId,
                [bufferAsUpload(buffer, `${kind}-${seed}.png`, "image/png")],
                {
                    source: augment ? "AUGMENTED" : "GENERATED",
                    generation: generation as unknown as Prisma.InputJsonObject,
                },
            ).catch((error: unknown) => {
                // Набор удалили посреди генерации — запись не создать
                throw new TaskError("tasks.error.datasetGone", {
                    cause: error,
                });
            });

            result.imageIds.push(saved.id);
            result.items[index] = saved.id;
            await ctx.saveResult(result);
        }

        // Ничего не сделано: отменили всё или убрали все фото крестиками — это отмена, не «готово»
        if (result.imageIds.length === 0) throw new TaskCancelledError();
        return result;
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /**
     * Модель есть, подключена к ComfyUI, включена и запускается на этом железе.
     * «Дополнить» — модель правки по фото (IMAGE_EDIT с референсами)
     */
    private async checkModel(
        modelId: string,
        augment: boolean,
    ): Promise<ModelDefinition> {
        const model = getModel(modelId);
        const connected = augment
            ? !!model?.workflow?.references
            : !!model?.workflow;
        if (
            !model ||
            !connected ||
            !(await this.aiModels.isAvailable(modelId, [
                augment ? "IMAGE_EDIT" : "TEXT_TO_IMAGE",
            ]))
        ) {
            throw new TaskError("tasks.error.modelUnavailable", {
                details: { modelId },
            });
        }
        return model;
    }

    /**
     * Текст пользователя + паспорт внешности персоны (если отмечено и заполнен).
     * «Дополнить»: в начале — ссылка на фото-референсы в формате модели (<ref_image_0> / <image_1>),
     * в конце — просьба сохранить лицо, волосы и фигуру
     */
    private async composePrompt(
        { params, personaId }: TaskContext<GenerateDatasetImagesTaskParams>,
        model: ModelDefinition,
    ): Promise<string> {
        const dataset = await this.prisma.personaDataset.findUnique({
            where: { id: params.datasetId },
            select: { persona: { select: { id: true, appearance: true } } },
        });
        if (!dataset || dataset.persona.id !== personaId) {
            throw new TaskError("tasks.error.datasetGone");
        }
        const passport = params.usePassport
            ? buildAppearancePrompt(parseAppearance(dataset.persona.appearance))
            : "";
        const text = [params.prompt.trim(), passport]
            .filter(Boolean)
            .join(", ");
        const spec = model.workflow?.references;
        const count = params.referenceIds?.length ?? 0;
        if (!spec || count === 0) return text;
        const refs = Array.from({ length: count }, (_, i) => spec.token(i));
        return [
            `The same person as in ${refs.join(" and ")}.`,
            // Точка между сценой и просьбой — иначе фразы слипаются
            `${text.replace(/[\s.,;]+$/, "")}.`,
            "Keep the face, hair and body exactly the same as in the reference.",
        ].join(" ");
    }

    /** Фото-референсы → ComfyUI; удалили — «Дополнить» не продолжить */
    private async uploadReferences(
        ids: string[],
        ctx: TaskContext<GenerateDatasetImagesTaskParams>,
    ): Promise<string[]> {
        const names: string[] = [];
        for (const id of ids) {
            try {
                const name = await uploadDatasetImage(
                    {
                        prisma: this.prisma,
                        image: this.image,
                        comfy: this.comfy,
                    },
                    id,
                    "ref",
                    { signal: ctx.signal, onProbe: ctx.onProbe },
                );
                if (!name) {
                    throw new TaskError("tasks.error.referenceGone", {
                        details: { imageId: id },
                    });
                }
                names.push(name);
            } catch (error) {
                if (ctx.signal.aborted) throw new TaskCancelledError();
                throw toComfyTaskError(this.comfy, error);
            }
        }
        return names;
    }

    /** Место в наборе — перед каждым фото (пока шла генерация, туда могли загрузить) */
    private async assertRoom(datasetId: string): Promise<void> {
        const count = await this.prisma.datasetImage.count({
            where: { datasetId },
        });
        if (count >= DATASET_MAX_IMAGES) {
            throw new TaskError("tasks.error.datasetFull", {
                details: { datasetId, count, max: DATASET_MAX_IMAGES },
            });
        }
    }

    /** Шаги из воркфлоу модели — для записи «с чем сгенерировано» */
    private defaultSteps(model: ModelDefinition): number | null {
        const ref = model.workflow?.inputs.steps;
        const value = ref && model.workflow?.api[ref.node]?.inputs[ref.input];
        return typeof value === "number" ? value : null;
    }
}
