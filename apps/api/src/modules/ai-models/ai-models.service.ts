import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
    DownloadedFiles,
    mapAiModel,
} from "@/modules/ai-models/ai-models.mapper";
import { allModels, getModel } from "@/modules/ai-models/registry";
import {
    ModelDefinition,
    WeightsFile,
    WeightsVariant,
} from "@/modules/ai-models/registry/types";
import { serializeTaskError } from "@/modules/task/task.error";
import { AiToolkitService } from "@/infrastructure/ai-toolkit/ai-toolkit.service";
import {
    AI_CAPABILITIES,
    AiCapability,
    AiEngineStatusDto,
    AiTrainerStatusDto,
    AiModelsOverviewDto,
} from "@myorg/shared/dto";
import { workflowFor } from "@/modules/ai-models/registry/workflow";

type Defaults = Partial<Record<AiCapability, string>>;

const toGb = (bytes?: number): number | null =>
    typeof bytes === "number" && bytes > 0
        ? Math.round((bytes / 1024 ** 3) * 10) / 10
        : null;

const CAPABILITIES = new Set<string>(AI_CAPABILITIES);

/** Сколько держать список скачанных файлов ComfyUI */
const DOWNLOADED_CACHE_MS = 10_000;

@Injectable()
export class AiModelsService {
    /** Какие файлы есть в ComfyUI — кэш на несколько секунд, чтобы не дёргать его на каждый запрос */
    private downloadedCache: { at: number; files: DownloadedFiles } | null =
        null;

    constructor(
        private prisma: PrismaService,
        private comfy: ComfyUiService,
        private aiToolkit: AiToolkitService,
    ) {}

    /** Отвечает ли ComfyUI: версия, устройство, память, очередь — для SUPERADMIN */
    async engineStatus(): Promise<AiEngineStatusDto> {
        const base = {
            name: "comfyui" as const,
            url: this.comfy.baseUrl,
            checkedAt: new Date().toISOString(),
        };
        try {
            const { stats, queue } = await this.comfy.ping();
            const device = stats.devices?.[0];
            return {
                ...base,
                online: true,
                version: stats.system?.comfyui_version ?? null,
                device: device?.type ?? null,
                vramTotalGb: toGb(device?.vram_total),
                vramFreeGb: toGb(device?.vram_free),
                queueRunning: queue.queue_running?.length ?? 0,
                queuePending: queue.queue_pending?.length ?? 0,
                errorData: null,
            };
        } catch (error) {
            return {
                ...base,
                online: false,
                version: null,
                device: null,
                vramTotalGb: null,
                vramFreeGb: null,
                queueRunning: 0,
                queuePending: 0,
                errorData: serializeTaskError(error),
            };
        }
    }

    /** Отвечает ли AI-Toolkit (обучение LoRA): папки, обучения в работе — для SUPERADMIN */
    async trainerStatus(): Promise<AiTrainerStatusDto> {
        const base = {
            name: "ai-toolkit" as const,
            url: this.aiToolkit.baseUrl,
            checkedAt: new Date().toISOString(),
        };
        try {
            const { settings, activeJobs } = await this.aiToolkit.ping();
            return {
                ...base,
                online: true,
                trainingFolder: settings.TRAINING_FOLDER || null,
                datasetsFolder: settings.DATASETS_FOLDER || null,
                jobsRunning: activeJobs.filter(
                    (j) => j.status === "running" || j.status === "stopping",
                ).length,
                jobsQueued: activeJobs.filter((j) => j.status === "queued")
                    .length,
                errorData: null,
            };
        } catch (error) {
            return {
                ...base,
                online: false,
                trainingFolder: null,
                datasetsFolder: null,
                jobsRunning: 0,
                jobsQueued: 0,
                errorData: serializeTaskError(error),
            };
        }
    }

    /** Все модели реестра с настройками и тем, какие версии весов скачаны — для SUPERADMIN */
    async getAll(): Promise<AiModelsOverviewDto> {
        return this.overview(() => true, await this.downloadedFiles());
    }

    /**
     * Только включённые — для выбора в интерфейсе; withFiles — ещё и какие версии весов скачаны.
     * capability — одно умение или несколько через запятую: модель должна уметь все.
     */
    async getAvailable(
        capability?: string,
        withFiles = false,
    ): Promise<AiModelsOverviewDto> {
        const caps = capability
            ? capability.split(",").map((c) => this.parseCapability(c.trim()))
            : [];
        return this.overview(
            (model, enabled) =>
                enabled && caps.every((c) => model.capabilities.includes(c)),
            // Скачанность версий весов — только по запросу («Мои настройки моделей»):
            // спрашивать ComfyUI на каждый выпадающий список незачем
            withFiles ? await this.downloadedFiles() : null,
        );
    }

    async setEnabled(
        id: string,
        enabled: boolean,
    ): Promise<AiModelsOverviewDto> {
        this.findModel(id);

        await this.prisma.$transaction([
            this.prisma.aiModelSetting.upsert({
                where: { modelId: id },
                create: { modelId: id, enabled },
                update: { enabled },
            }),
            // Выключенная модель не может оставаться моделью по умолчанию
            ...(enabled
                ? []
                : [
                      this.prisma.aiModelDefault.deleteMany({
                          where: { modelId: id },
                      }),
                  ]),
        ]);

        return this.getAll();
    }

    async setDefault(
        capability: string,
        modelId: string,
    ): Promise<AiModelsOverviewDto> {
        const cap = this.parseCapability(capability);
        const model = this.findModel(modelId);

        if (!model.capabilities.includes(cap)) {
            throw new BadRequestException("У модели нет этого умения");
        }
        // Обучение LoRA идёт не через воркфлоу ComfyUI (этап 4) — базу выбирают заранее
        if (cap !== "LORA_TRAINING" && !workflowFor(model, cap)) {
            throw new BadRequestException(
                "Модель не подключена к ComfyUI для этого действия",
            );
        }
        const setting = await this.prisma.aiModelSetting.findUnique({
            where: { modelId },
        });
        if (!setting?.enabled) {
            throw new BadRequestException("Сначала включите модель");
        }

        await this.prisma.aiModelDefault.upsert({
            where: { capability: cap },
            create: { capability: cap, modelId },
            update: { modelId },
        });

        return this.getAll();
    }

    async clearDefault(capability: string): Promise<AiModelsOverviewDto> {
        const cap = this.parseCapability(capability);
        await this.prisma.aiModelDefault.deleteMany({
            where: { capability: cap },
        });
        return this.getAll();
    }

    /**
     * Можно ли сейчас использовать модель: есть в реестре, умеет все нужные умения,
     * включена SUPERADMIN-ом.
     */
    async isAvailable(
        modelId: string,
        capabilities: AiCapability[],
    ): Promise<boolean> {
        const model = getModel(modelId);
        if (
            !model ||
            !capabilities.every((c) => model.capabilities.includes(c))
        ) {
            return false;
        }
        const setting = await this.prisma.aiModelSetting.findUnique({
            where: { modelId },
        });
        return setting?.enabled ?? false;
    }

    /** Модель «по умолчанию» для умения, если она сейчас доступна; иначе null */
    async defaultFor(capability: AiCapability): Promise<string | null> {
        const row = await this.prisma.aiModelDefault.findUnique({
            where: { capability },
        });
        if (!row) return null;
        return (await this.isAvailable(row.modelId, [capability]))
            ? row.modelId
            : null;
    }

    /** Название и доступность сразу для нескольких моделей — одним запросом к БД */
    async resolve(
        modelIds: string[],
    ): Promise<Map<string, { name: string; available: boolean }>> {
        const unique = [...new Set(modelIds)];
        const settings = await this.prisma.aiModelSetting.findMany({
            where: { modelId: { in: unique }, enabled: true },
            select: { modelId: true },
        });
        const enabled = new Set(settings.map((s) => s.modelId));

        return new Map(
            unique.map((id) => {
                const model = getModel(id);
                return [
                    id,
                    {
                        name: model?.name ?? id,
                        available: !!model && enabled.has(id),
                    },
                ];
            }),
        );
    }

    /**
     * Скачана ли версия весов (проверка перед запуском, без кэша): true / false;
     * null — проверять нечего (скачивается сама, файлы не описаны) или ComfyUI не ответил
     */
    async weightsDownloaded(variant: WeightsVariant): Promise<boolean | null> {
        if (variant.autoDownload) return null;
        return this.filesDownloaded(variant.files);
    }

    /** Есть ли все файлы в ComfyUI (без кэша); null — проверять нечего или ComfyUI не ответил */
    async filesDownloaded(
        list: readonly WeightsFile[],
    ): Promise<boolean | null> {
        if (list.length === 0) return null;
        const files = await this.downloadedFiles(true);
        if (!files) return null;
        return list.every((f) => files.get(f.folder)?.has(f.name));
    }

    /**
     * Файлы в папках моделей ComfyUI, которые нужны версиям весов реестра.
     * ComfyUI не отвечает — null («не проверяли»), без ошибки
     */
    private async downloadedFiles(fresh = false): Promise<DownloadedFiles> {
        if (
            !fresh &&
            this.downloadedCache &&
            Date.now() - this.downloadedCache.at < DOWNLOADED_CACHE_MS
        ) {
            return this.downloadedCache.files;
        }
        const folders = [
            ...new Set(
                allModels().flatMap((m) => [
                    ...m.weights.flatMap((w) => w.files.map((f) => f.folder)),
                    ...(m.settings ?? []).flatMap((s) =>
                        (s.requiresFiles ?? []).map((f) => f.folder),
                    ),
                ]),
            ),
        ];
        // Папки нет (например, не установлен ComfyUI-GGUF) — значит, и файлов нет;
        // не ответила ни одна — ComfyUI недоступен, «не проверено»
        const lists = await Promise.allSettled(
            folders.map((f) => this.comfy.listModels(f)),
        );
        const files: DownloadedFiles = lists.every(
            (r) => r.status === "rejected",
        )
            ? null
            : new Map(
                  folders.map((f, i) => {
                      const r = lists[i];
                      return [
                          f,
                          new Set(r.status === "fulfilled" ? r.value : []),
                      ];
                  }),
              );
        this.downloadedCache = { at: Date.now(), files };
        return files;
    }

    private async overview(
        filter: (model: ModelDefinition, enabled: boolean) => boolean,
        downloaded: DownloadedFiles = null,
    ): Promise<AiModelsOverviewDto> {
        const [settings, defaultRows, weightsRows] = await Promise.all([
            this.prisma.aiModelSetting.findMany(),
            this.prisma.aiModelDefault.findMany(),
            // Версия весов по умолчанию для всех (SUPERADMIN) — общая для модели
            this.prisma.aiModelParam.findMany({ where: { key: "weights" } }),
        ]);
        const savedWeights = new Map(
            weightsRows.map((r) => [r.modelId, r.value] as const),
        );
        const enabledIds = new Set(
            settings.filter((s) => s.enabled).map((s) => s.modelId),
        );

        // Записи в БД могут ссылаться на удалённую из реестра или уже неподходящую модель —
        // такие «по умолчанию» молча не учитываем
        const defaults: Defaults = {};
        for (const row of defaultRows) {
            const model = getModel(row.modelId);
            if (
                CAPABILITIES.has(row.capability) &&
                model &&
                enabledIds.has(model.id) &&
                model.capabilities.includes(row.capability as AiCapability)
            ) {
                defaults[row.capability as AiCapability] = model.id;
            }
        }

        const models = allModels()
            .filter((m) => filter(m, enabledIds.has(m.id)))
            .map((m) =>
                mapAiModel(
                    m,
                    enabledIds.has(m.id),
                    AI_CAPABILITIES.filter((c) => defaults[c] === m.id),
                    downloaded,
                    defaultWeightsOf(m, savedWeights.get(m.id)),
                ),
            );

        const visible = new Set(models.map((m) => m.id));
        const visibleDefaults: Defaults = {};
        for (const [cap, id] of Object.entries(defaults)) {
            if (visible.has(id)) visibleDefaults[cap as AiCapability] = id;
        }

        return { models, defaults: visibleDefaults };
    }

    private findModel(id: string): ModelDefinition {
        const model = getModel(id);
        if (!model) throw new NotFoundException();
        return model;
    }

    private parseCapability(value: string): AiCapability {
        if (!CAPABILITIES.has(value)) {
            throw new BadRequestException("Неизвестное умение");
        }
        return value as AiCapability;
    }
}

/** Версия весов по умолчанию: сохранённая SUPERADMIN (если такая есть), иначе основная */
function defaultWeightsOf(
    model: ModelDefinition,
    saved: unknown,
): string | null {
    if (
        typeof saved === "string" &&
        model.weights.some((w) => w.id === saved)
    ) {
        return saved;
    }
    return model.weights[0]?.id ?? null;
}
