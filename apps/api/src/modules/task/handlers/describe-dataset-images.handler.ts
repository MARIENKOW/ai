import { extname } from "node:path";
import { Injectable } from "@nestjs/common";
import {
    ComfyUiLostError,
    ComfyUiUnavailableError,
} from "@/infrastructure/comfyui/comfyui.error";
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
import { buildWorkflow } from "@/modules/ai-models/registry/workflow";
import {
    assertComfyOnline,
    connectionStage,
    toComfyTaskError,
    waitComfyOnline,
} from "@/modules/task/handlers/comfy.task";
import {
    TaskCancelledError,
    TaskContext,
    TaskError,
    TaskHandler,
} from "@/modules/task/task.types";
import { DatasetImageCaptionMetaDto } from "@myorg/shared/dto";
import {
    DescribeDatasetImagesTaskParams,
    DescribeDatasetImagesTaskParamsSchema,
} from "@myorg/shared/form";

/** Готовое описание одного фото */
export interface DescribedItem {
    imageId: string;
    text: string;
}

/** Что задача отдаёт в result (по ходу и в конце) — фронт показывает текст и обновляет набор */
export interface DescribeDatasetImagesResult {
    datasetId: string;
    /** Номер в пакете (0..n-1, порядок params.imageIds) → описание */
    items: Record<number, DescribedItem>;
    /** id фото, чья подпись уже записана (save) — по нему фронт обновляет набор */
    imageIds: string[];
    /** Фото удалили, пока шла задача — пропущены */
    goneItems: number[];
    /** Фото, отправленное в ComfyUI, — чтобы после перезапуска API забрать его текст */
    pending?: { index: number; promptId: string };
}

/** result из БД → наш тип (старое/битое — null) */
const asResult = (value: unknown): DescribeDatasetImagesResult | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }
    const r = value as Partial<DescribeDatasetImagesResult>;
    return {
        datasetId: typeof r.datasetId === "string" ? r.datasetId : "",
        items: r.items && typeof r.items === "object" ? r.items : {},
        imageIds: Array.isArray(r.imageIds) ? r.imageIds : [],
        goneItems: Array.isArray(r.goneItems) ? r.goneItems : [],
        pending:
            r.pending && typeof r.pending.promptId === "string"
                ? r.pending
                : undefined,
    };
};

/** Лишние пробелы и переводы строк из ответа модели */
const cleanText = (text: string): string => text.replace(/\s+/g, " ").trim();

/**
 * «Описать фото» (Florence-2 PromptGen в ComfyUI): по одному фото — загрузить в ComfyUI,
 * получить текст (подпись для обучения или промпт для генерации), при save — записать
 * в подпись фото с пометкой «автоматическая». Готовые остаются при отмене и ошибке.
 */
@Injectable()
export class DescribeDatasetImagesHandler implements TaskHandler<
    DescribeDatasetImagesTaskParams,
    DescribeDatasetImagesResult
> {
    readonly type = "DESCRIBE_DATASET_IMAGES" as const;
    readonly paramsSchema = DescribeDatasetImagesTaskParamsSchema;

    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private comfy: ComfyUiService,
        private aiModels: AiModelsService,
    ) {}

    /** Продолжается после падения API: забирает текст, который ComfyUI успел сделать */
    readonly resumable = true;

    /** «Не плодить»: ComfyUI закрыт — задачу не создаём */
    assertCanStart(): Promise<void> {
        return assertComfyOnline(this.comfy);
    }

    /** «Доделать N» — только не описанные (готовые, отменённые и удалённые фото не повторяем) */
    retryParams(
        params: DescribeDatasetImagesTaskParams,
        result: unknown,
        skipItems: number[],
    ): DescribeDatasetImagesTaskParams | null {
        const r = asResult(result);
        const closed = new Set([
            ...Object.keys(r?.items ?? {}).map(Number),
            ...(r?.goneItems ?? []),
            ...skipItems,
        ]);
        const imageIds = params.imageIds.filter((_, i) => !closed.has(i));
        return imageIds.length > 0 ? { ...params, imageIds } : null;
    }

    async run(
        ctx: TaskContext<DescribeDatasetImagesTaskParams>,
    ): Promise<DescribeDatasetImagesResult> {
        const { params, signal, progress } = ctx;
        const previous = ctx.resumed ? asResult(ctx.previousResult) : null;
        progress({
            progress: 0,
            stage: previous ? "tasks.stage.resuming" : "tasks.stage.checking",
        });

        const model = await this.checkModel(params.modelId);
        await waitComfyOnline(this.comfy, ctx);
        const task = model.workflow!.describeTasks![params.mode];

        const result: DescribeDatasetImagesResult = {
            datasetId: params.datasetId,
            items: { ...(previous?.items ?? {}) },
            imageIds: [...(previous?.imageIds ?? [])],
            goneItems: [...(previous?.goneItems ?? [])],
        };
        const pending = previous?.pending ?? null;
        const total = params.imageIds.length;
        const percent = (index: number) =>
            Math.min(99, Math.round((index / total) * 100));

        for (let index = 0; index < total; index++) {
            if (signal.aborted) break;
            if (
                result.items[index] ||
                result.goneItems.includes(index) ||
                ctx.isSkipped(index)
            ) {
                continue;
            }
            const imageId = params.imageIds[index];
            const stage = {
                stage: "tasks.stage.describing",
                stageParams: { current: index + 1, total },
            };
            progress({ progress: percent(index), ...stage });

            // Своя отмена для фото: крестик прерывает только его
            const item = new AbortController();
            const unsubscribe = ctx.onSkip((i) => i === index && item.abort());
            const options: ComfyRunOptions = {
                signal: AbortSignal.any([signal, item.signal]),
                onQueued: (promptId) =>
                    void ctx.saveResult({
                        ...result,
                        pending: { index, promptId },
                    }),
                // ComfyUI пропал — «попытка N из M через …», вернулся — дальше
                onConnection: (connection) =>
                    progress(
                        connectionStage(connection, percent(index), stage),
                    ),
                onProbe: ctx.onProbe,
            };

            let text: string;
            try {
                let run: ComfyRunResult | null = null;
                // Фото, которое шло до падения API: сперва забрать готовый текст у ComfyUI
                if (pending?.index === index) {
                    try {
                        run = await this.comfy.resume(
                            pending.promptId,
                            options,
                        );
                    } catch (error) {
                        // ComfyUI тоже перезапускали — задания нет, описываем заново
                        if (!(error instanceof ComfyUiLostError)) throw error;
                    }
                }
                if (!run) {
                    const uploaded = await this.upload(imageId, options);
                    if (!uploaded) {
                        // Фото удалили, пока шла задача — пропускаем
                        result.goneItems.push(index);
                        await ctx.saveResult(result);
                        continue;
                    }
                    run = await this.comfy.run(
                        buildWorkflow(model, { image: uploaded, task }),
                        options,
                    );
                }
                text = cleanText(run.texts[0] ?? "");
                if (!text) {
                    throw new TaskError("tasks.error.noText", {
                        details: { promptId: run.promptId, texts: run.texts },
                    });
                }
            } catch (error) {
                if (signal.aborted) break; // «Отменить всё» — готовые остаются
                if (ctx.isSkipped(index)) continue; // крестик на этом фото
                throw toComfyTaskError(this.comfy, error);
            } finally {
                unsubscribe();
            }

            if (params.save) {
                const saved = await this.saveCaption(imageId, text, ctx);
                if (saved) result.imageIds.push(imageId);
                else result.goneItems.push(index);
            }
            result.items[index] = { imageId, text };
            await ctx.saveResult(result);
        }

        // Ничего не описано: отменили всё или убрали все фото крестиками — это отмена, не «готово»
        if (Object.keys(result.items).length === 0) {
            throw new TaskCancelledError();
        }
        return result;
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /** Модель есть, умеет описывать фото, включена и запускается на этом железе */
    private async checkModel(modelId: string): Promise<ModelDefinition> {
        const model = getModel(modelId);
        if (
            !model?.workflow?.describeTasks ||
            !(await this.aiModels.isAvailable(modelId, ["CAPTION"]))
        ) {
            throw new TaskError("tasks.error.modelUnavailable", {
                details: { modelId },
            });
        }
        return model;
    }

    /**
     * Загрузить фото в ComfyUI (копию для обучения, её нет — оригинал); имя для Load Image.
     * Фото удалено — null. ComfyUI не отвечает — те же попытки переподключения.
     */
    private async upload(
        imageId: string,
        options: ComfyRunOptions,
    ): Promise<string | null> {
        const row = await this.prisma.datasetImage.findUnique({
            where: { id: imageId },
            select: { originalId: true, trainId: true },
        });
        if (!row) return null;
        const file = await this.image
            .readFile(row.trainId ?? row.originalId)
            .catch(() => null);
        if (!file) return null;
        const name = `describe-${imageId}${extname(file.filename)}`;
        try {
            return (
                await this.comfy.uploadImage(file.buffer, name, options.signal)
            ).name;
        } catch (error) {
            if (!(error instanceof ComfyUiUnavailableError)) throw error;
            await this.comfy.ensureOnline(options);
            return (
                await this.comfy.uploadImage(file.buffer, name, options.signal)
            ).name;
        }
    }

    /** Записать подпись с пометкой «автоматическая»; фото удалили — false */
    private async saveCaption(
        imageId: string,
        text: string,
        ctx: TaskContext<DescribeDatasetImagesTaskParams>,
    ): Promise<boolean> {
        const captionMeta: DatasetImageCaptionMetaDto = {
            modelId: ctx.params.modelId,
            mode: ctx.params.mode,
            taskId: ctx.taskId,
            at: new Date().toISOString(),
        };
        const { count } = await this.prisma.datasetImage.updateMany({
            where: { id: imageId },
            data: { caption: text, captionMeta: { ...captionMeta } },
        });
        return count > 0;
    }
}
