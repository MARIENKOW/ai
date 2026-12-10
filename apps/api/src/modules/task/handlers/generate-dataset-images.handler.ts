import { normalizeLoraFile } from "@/modules/ai-models/model-loras.service";
import sharp from "sharp";
import { randomInt } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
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
import {
    assertModelConfig,
    modelConfig,
} from "@/modules/task/handlers/model-config.task";
import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { getModel } from "@/modules/ai-models/registry";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import {
    boundValues,
    buildWorkflow,
    negativeWorks,
    workflowFor,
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
    asFailures,
    assertComfyOnline,
    assertNodesInstalled,
    ItemFailure,
    itemFailure,
    outputName,
    setOutputName,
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
    /** Номер плитки → её ошибка (остальные фото делались дальше; «Продолжить» повторит их) */
    failed?: Record<number, ItemFailure>;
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
        failed: asFailures(r.failed),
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
    private readonly logger = new Logger(GenerateDatasetImagesHandler.name);

    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private comfy: ComfyUiService,
        private aiModels: AiModelsService,
        private aiParams: AiModelParamsService,
    ) {}

    /** Для проверки и снимка настроек модели (model-config.task.ts) */
    private get configDeps() {
        return { aiModels: this.aiModels, aiParams: this.aiParams };
    }

    /** Продолжается после падения API: забирает фото, которое ComfyUI успел сделать */
    readonly resumable = true;

    /**
     * «Не плодить»: ComfyUI закрыт, снимок настроек больше не разрешён или версия весов
     * не скачана — задачу не создаём (форма, «Повторить», «Доделать» скажут сразу)
     */
    async assertCanStart(
        params: GenerateDatasetImagesTaskParams,
    ): Promise<void> {
        await assertComfyOnline(this.comfy);
        await assertNodesInstalled(
            this.comfy,
            params.modelId,
            (params.referenceIds?.length ?? 0) > 0
                ? "IMAGE_EDIT"
                : "TEXT_TO_IMAGE",
        );
        await assertModelConfig(this.configDeps, params.modelId, params.config);
    }

    /**
     * Файлы выбранных LoRA → имена, как их отдаёт ComfyUI (сравниваем через «/»: на Windows
     * он отдаёт «\\»). Файла нет — понятная ошибка с именами; ComfyUI не ответил — как есть
     */
    private async comfyLoras(
        files: { file: string; strength: number; name: string }[],
    ): Promise<{ name: string; strength: number }[]> {
        if (files.length === 0) return [];
        const listed = await this.comfy.listModels("loras").catch(() => null);
        if (!listed) {
            return files.map((f) => ({ name: f.file, strength: f.strength }));
        }
        const byNormal = new Map(listed.map((n) => [normalizeLoraFile(n), n]));
        const missing = files.filter(
            (f) => !byNormal.has(normalizeLoraFile(f.file)),
        );
        if (missing.length > 0) {
            throw new TaskError("tasks.error.loraMissing", {
                details: {
                    loras: missing
                        .map((f) => `${f.name} (${f.file})`)
                        .join(", "),
                },
            });
        }
        return files.map((f) => ({
            name: byNormal.get(normalizeLoraFile(f.file))!,
            strength: f.strength,
        }));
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
        // «Дополнить» — воркфлоу правки по фото, иначе — «фото по тексту» (у Klein — отдельный)
        const capability = augment ? "IMAGE_EDIT" : "TEXT_TO_IMAGE";
        // Настройки модели (шаги, CFG, версия весов…) — снимок, сделанный при создании задачи
        const config = await modelConfig(this.configDeps, model, params.config);
        await waitComfyOnline(this.comfy, ctx);
        const fullPrompt = await this.composePrompt(ctx, model);
        // Референсы загружаем в ComfyUI один раз на запуск (после перезапуска API — снова)
        const references = augment
            ? await this.uploadReferences(params.referenceIds ?? [], ctx)
            : [];
        // Выбранные LoRA: имена как их видит ComfyUI (на Windows — «папка\\файл»); нет файла — ошибка
        const loras = await this.comfyLoras(params.loraFiles ?? []);
        const { width, height } = GENERATE_SIZES[params.size];
        const steps = typeof config.steps === "number" ? config.steps : null;
        // Негатив — только если воркфлоу его учитывает (вход есть и cfg > 1); иначе — как в файле
        const negativePrompt =
            negativeWorks(model, capability, config) &&
            params.negativePrompt?.trim()
                ? params.negativePrompt.trim()
                : null;

        // Продолжение: готовые фото уже в наборе — их не трогаем
        const result: GenerateDatasetImagesResult = {
            datasetId: params.datasetId,
            imageIds: [...(previous?.imageIds ?? [])],
            items: { ...(previous?.items ?? {}) },
            // Ошибки прошлого запуска — фото повторяются заново (ошибка снимется, если получится)
            failed: { ...(previous?.failed ?? {}) },
        };
        const failed = result.failed!;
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
            const name = outputName(ctx.taskId, index);
            const options: ComfyRunOptions = {
                signal: AbortSignal.any([signal, item.signal]),
                // Наше имя картинки: ComfyUI забыл задание — найдём готовый файл по нему
                output: name,
                // id задания — в БД до отправки: упадёт исполнитель — новый заберёт готовое
                beforeSubmit: (promptId) =>
                    ctx.saveResult({
                        ...result,
                        pending: { index, seed, promptId },
                    }),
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
                    setOutputName(
                        buildWorkflow(
                            model,
                            capability,
                            // У моделей правки нет размера (как у референса) — подставляем только привязанное
                            boundValues(model, capability, {
                                prompt: fullPrompt,
                                ...(negativePrompt && { negativePrompt }),
                                width,
                                height,
                                seed,
                                batchSize: 1,
                            }),
                            references,
                            config,
                            loras,
                        ),
                        name,
                    ),
                    options,
                );
                if (run.images.length === 0) {
                    throw new TaskError("tasks.error.noImages", {
                        details: { promptId: run.promptId },
                    });
                }
                // Обрыв посреди скачивания — не ошибка фото: ждём ComfyUI и скачиваем снова
                buffer = await this.comfy.downloadImageWait(
                    run.images[0],
                    options,
                );
            } catch (error) {
                if (signal.aborted) break; // «Отменить всё» — готовые остаются
                if (ctx.isSkipped(index)) continue; // крестик на этой плитке
                // Ошибка — только этого фото: запоминаем и делаем остальные
                failed[index] = itemFailure(this.comfy, error, {
                    index,
                    seed,
                    modelId: model.id,
                });
                this.logger.warn(
                    `Photo ${index + 1}/${total} failed [${ctx.taskId}]: ${failed[index].error}`,
                );
                await ctx.saveResult(result);
                continue;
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
                config,
                // С какими LoRA и силой (название — на момент запуска)
                loras: (params.loraFiles ?? []).map((l) => ({
                    kind: l.kind,
                    id: l.id,
                    name: l.name,
                    file: l.file,
                    strength: l.strength,
                })),
            };
            const kind = augment ? "augmented" : "generated";
            // Задачу забрал другой исполнитель — фото добавит он, иначе вышел бы дубль
            await ctx.ensureOwned();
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
            delete failed[index];
            await ctx.saveResult(result);
        }

        // Остановили «Отменить всё» — что успели, остаётся (ошибки по фото не важны)
        if (signal.aborted) {
            if (result.imageIds.length === 0) throw new TaskCancelledError();
            return result;
        }
        // Часть фото с ошибками — задача «ошибка» (причины — у плиток), «Продолжить» повторит их
        const failedCount = Object.keys(failed).length;
        if (failedCount > 0) {
            throw new TaskError("tasks.error.someFailed", {
                details: { failed: failedCount, done: result.imageIds.length },
            });
        }
        // Ничего не сделано: убрали все фото крестиками — это отмена, не «готово»
        if (result.imageIds.length === 0) throw new TaskCancelledError();
        return result;
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /**
     * Модель есть, подключена к ComfyUI для этого действия и включена.
     * «Дополнить» — модель правки по фото (IMAGE_EDIT с референсами)
     */
    private async checkModel(
        modelId: string,
        augment: boolean,
    ): Promise<ModelDefinition> {
        const model = getModel(modelId);
        const connected =
            !!model &&
            !!workflowFor(model, augment ? "IMAGE_EDIT" : "TEXT_TO_IMAGE");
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
        const spec = workflowFor(model, "IMAGE_EDIT")?.references;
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
}
