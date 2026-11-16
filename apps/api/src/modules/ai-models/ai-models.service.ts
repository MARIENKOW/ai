import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { env } from "@/config";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { mapAiModel } from "@/modules/ai-models/ai-models.mapper";
import { AI_MODELS, getModel } from "@/modules/ai-models/registry";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import { serializeTaskError } from "@/modules/task/task.error";
import {
    AI_CAPABILITIES,
    AiCapability,
    AiEngineStatusDto,
    AiModelsOverviewDto,
} from "@myorg/shared/dto";

type Defaults = Partial<Record<AiCapability, string>>;

const toGb = (bytes?: number): number | null =>
    typeof bytes === "number" && bytes > 0
        ? Math.round((bytes / 1024 ** 3) * 10) / 10
        : null;

const CAPABILITIES = new Set<string>(AI_CAPABILITIES);

@Injectable()
export class AiModelsService {
    private readonly profile = env.COMPUTE_PROFILE;

    constructor(
        private prisma: PrismaService,
        private comfy: ComfyUiService,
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

    /** Все модели реестра с настройками — для SUPERADMIN */
    async getAll(): Promise<AiModelsOverviewDto> {
        return this.overview(() => true);
    }

    /**
     * Только включённые и запускаемые на этом железе — для выбора в интерфейсе.
     * capability — одно умение или несколько через запятую: модель должна уметь все.
     */
    async getAvailable(capability?: string): Promise<AiModelsOverviewDto> {
        const caps = capability
            ? capability.split(",").map((c) => this.parseCapability(c.trim()))
            : [];
        return this.overview(
            (model, enabled) =>
                enabled &&
                this.isRunnable(model) &&
                caps.every((c) => model.capabilities.includes(c)),
        );
    }

    async setEnabled(
        id: string,
        enabled: boolean,
    ): Promise<AiModelsOverviewDto> {
        const model = this.findModel(id);
        if (enabled && !this.isRunnable(model)) {
            throw new BadRequestException(
                "Модель не поддерживается на этом железе",
            );
        }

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
        if (!this.isRunnable(model)) {
            throw new BadRequestException(
                "Модель не поддерживается на этом железе",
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
     * включена SUPERADMIN-ом и запускается на этом железе.
     */
    async isAvailable(
        modelId: string,
        capabilities: AiCapability[],
    ): Promise<boolean> {
        const model = getModel(modelId);
        if (
            !model ||
            !capabilities.every((c) => model.capabilities.includes(c)) ||
            !this.isRunnable(model)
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
                        available:
                            !!model &&
                            enabled.has(id) &&
                            this.isRunnable(model),
                    },
                ];
            }),
        );
    }

    private async overview(
        filter: (model: ModelDefinition, enabled: boolean) => boolean,
    ): Promise<AiModelsOverviewDto> {
        const [settings, defaultRows] = await Promise.all([
            this.prisma.aiModelSetting.findMany(),
            this.prisma.aiModelDefault.findMany(),
        ]);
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
                this.isRunnable(model) &&
                model.capabilities.includes(row.capability as AiCapability)
            ) {
                defaults[row.capability as AiCapability] = model.id;
            }
        }

        const models = AI_MODELS.filter((m) =>
            filter(m, enabledIds.has(m.id)),
        ).map((m) =>
            mapAiModel(
                m,
                this.profile,
                enabledIds.has(m.id),
                AI_CAPABILITIES.filter((c) => defaults[c] === m.id),
            ),
        );

        const visible = new Set(models.map((m) => m.id));
        const visibleDefaults: Defaults = {};
        for (const [cap, id] of Object.entries(defaults)) {
            if (visible.has(id)) visibleDefaults[cap as AiCapability] = id;
        }

        return { profile: this.profile, models, defaults: visibleDefaults };
    }

    private isRunnable(model: ModelDefinition): boolean {
        return model.variants[this.profile].status !== "unsupported";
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
