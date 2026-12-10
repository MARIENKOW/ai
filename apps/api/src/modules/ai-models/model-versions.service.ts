import {
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
    OnModuleDestroy,
    OnModuleInit,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { I18nService } from "nestjs-i18n";
import { Prisma } from "@/generated/prisma";
import { ValidationException } from "@/common/exception/validation.exception";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminActor } from "@/modules/auth/auth.type";
import {
    getModel,
    getRegistryModel,
    setCustomVersions,
} from "@/modules/ai-models/registry";
import {
    LOADER_SLOTS,
    LoaderSlotName,
    ModelDefinition,
    WeightsFile,
    WeightsNode,
    WeightsVariant,
} from "@/modules/ai-models/registry/types";
import {
    isValidSettingValue,
    versionSettingDefs,
} from "@/modules/ai-models/registry/workflow";
import {
    AiLoaderSlot,
    ComfyFileDto,
    ComfyFilesDto,
    isTrainingSettingKey,
} from "@myorg/shared/dto";
import {
    SaveModelVersionDtoInput,
    SaveModelVersionDtoOutput,
} from "@myorg/shared/form";
import { MessageKeyType, MessageStructure } from "@myorg/shared/i18n";

type VersionRow = Prisma.AiModelVersionGetPayload<object>;
type SlotFiles = Partial<Record<LoaderSlotName, string>>;

/** Версии перечитываем периодически — у исполнителя задач (другой процесс) тоже */
const REFRESH_MS = 30_000;

/** Имя файла в ноде-загрузчике (unet_name / clip_name / vae_name) */
export const nodeFile = (node: WeightsNode | undefined): string | null => {
    if (!node) return null;
    for (const key of ["unet_name", "clip_name", "vae_name", "ckpt_name"]) {
        const value = node.inputs[key];
        if (typeof value === "string") return value;
    }
    return null;
};

/** В какой список ComfyUI попадает файл слота (.gguf ComfyUI-GGUF показывает отдельно) */
const fileFolder = (
    slot: LoaderSlotName,
    folder: "diffusion_models" | "text_encoders" | "vae",
    file: string,
): WeightsFile["folder"] => {
    if (file.endsWith(".gguf")) {
        if (slot === "model") return "unet_gguf";
        if (slot === "clip") return "clip_gguf";
    }
    return folder;
};

const asObject = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};

/** Файлы версии по слотам (для «Взять настройки из…» и правки) */
export function slotFilesOf(
    model: ModelDefinition,
    version: WeightsVariant,
): SlotFiles {
    const files: SlotFiles = {};
    for (const name of LOADER_SLOTS) {
        const slot = model.slots?.[name];
        const file = slot ? nodeFile(version.nodes[slot.node]) : null;
        if (file) files[name] = file;
    }
    return files;
}

/**
 * Версии весов моделей со слотами (SUPERADMIN, вкладка «Версии весов» на странице модели):
 * файлы по слотам-загрузчикам шаблона и свои стандартные значения / границы настроек.
 * Все версии таких моделей — в базе (первая по порядку — основная). Держит их в реестре
 * (setCustomVersions): выбор, настройки, сборка воркфлоу, проверка «скачана ли»
 */
@Injectable()
export class ModelVersionsService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(ModelVersionsService.name);
    private timer: NodeJS.Timeout | null = null;

    constructor(
        private prisma: PrismaService,
        private comfy: ComfyUiService,
        private i18n: I18nService<MessageStructure>,
    ) {}

    async onModuleInit(): Promise<void> {
        await this.refresh().catch((error: unknown) =>
            this.logger.warn("Weights versions not loaded", error),
        );
        this.timer = setInterval(() => {
            this.refresh().catch(() => undefined);
        }, REFRESH_MS);
        this.timer.unref();
    }

    onModuleDestroy(): void {
        if (this.timer) clearInterval(this.timer);
    }

    /** Перечитать версии из базы и подложить их в реестр (по порядку; первая — основная) */
    async refresh(): Promise<void> {
        const rows = await this.prisma.aiModelVersion.findMany({
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        });
        const byModel = new Map<string, VersionRow[]>();
        for (const row of rows) {
            const list = byModel.get(row.modelId) ?? [];
            list.push(row);
            byModel.set(row.modelId, list);
        }
        const map = new Map<string, WeightsVariant[]>();
        for (const [modelId, list] of byModel) {
            const base = getRegistryModel(modelId);
            if (!base?.slots) continue;
            const main = asObject(list[0].files) as SlotFiles;
            map.set(
                modelId,
                list.map((row) => this.toVariant(base, row, main)),
            );
        }
        setCustomVersions(map);
    }

    /**
     * Файлы папки ComfyUI для слота (вместе с .gguf из списка ComfyUI-GGUF) — с путём на диске
     * и размером; null — не ответил
     */
    async files(
        modelId: string,
        slotName: AiLoaderSlot,
    ): Promise<ComfyFilesDto> {
        const model = this.findModel(modelId);
        const slot = model.slots?.[slotName];
        if (!slot) throw new BadRequestException();
        const folders: string[] = [slot.folder];
        if (slotName === "model") folders.push("unet_gguf");
        if (slotName === "clip") folders.push("clip_gguf");
        const lists = await Promise.allSettled(
            folders.map((f) => this.comfy.listModelFiles(f)),
        );
        if (lists.every((r) => r.status === "rejected")) return { files: null };
        const files = new Map<string, ComfyFileDto>();
        for (const r of lists) {
            if (r.status !== "fulfilled") continue;
            for (const f of r.value)
                if (!files.has(f.name)) files.set(f.name, f);
        }
        return {
            files: [...files.values()].sort((a, b) =>
                a.name.localeCompare(b.name),
            ),
        };
    }

    /** Новая версия — в конец списка; первая у модели становится основной */
    async create(
        actor: AdminActor,
        modelId: string,
        body: SaveModelVersionDtoOutput,
    ): Promise<void> {
        const model = this.findModel(modelId);
        const last = await this.prisma.aiModelVersion.findFirst({
            where: { modelId: model.id },
            orderBy: { position: "desc" },
            select: { position: true },
        });
        this.validate(model, body, !last);
        await this.prisma.aiModelVersion.create({
            data: {
                modelId: model.id,
                key: `custom-${randomUUID().slice(0, 8)}`,
                position: last ? last.position + 1 : 0,
                ...this.data(body),
                createdById: actor.admin.id,
            },
        });
        await this.refresh();
    }

    async update(
        modelId: string,
        id: string,
        body: SaveModelVersionDtoOutput,
    ): Promise<void> {
        const model = this.findModel(modelId);
        const row = await this.find(model.id, id);
        const main = await this.mainOf(model.id);
        this.validate(model, body, main?.id === row.id);
        await this.prisma.aiModelVersion.update({
            where: { id },
            data: this.data(body),
        });
        await this.refresh();
    }

    /**
     * Сделать основной: она первая в списке и по умолчанию в коде; пустые слоты других
     * версий берут её файлы — поэтому у основной должны быть все файлы
     */
    async setMain(modelId: string, id: string): Promise<void> {
        const model = this.findModel(modelId);
        const row = await this.find(model.id, id);
        const files = asObject(row.files) as SlotFiles;
        const missing = LOADER_SLOTS.filter(
            (name) => model.slots?.[name] && !files[name]?.trim(),
        );
        if (missing.length) {
            throw this.rootError(
                "pages.admin.aiModels.versions.errors.mainFiles",
            );
        }
        const rows = await this.prisma.aiModelVersion.findMany({
            where: { modelId: model.id },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            select: { id: true },
        });
        const order = [
            row.id,
            ...rows.map((r) => r.id).filter((x) => x !== row.id),
        ];
        await this.prisma.$transaction(
            order.map((versionId, position) =>
                this.prisma.aiModelVersion.update({
                    where: { id: versionId },
                    data: { position },
                }),
            ),
        );
        await this.refresh();
    }

    /**
     * Удалить версию (основную нельзя — сначала сделать основной другую). Где она была
     * выбрана (по умолчанию, лично, в старых задачах) — дальше берётся основная; файлы в
     * ComfyUI не трогаем
     */
    async delete(modelId: string, id: string): Promise<void> {
        const model = this.findModel(modelId);
        const row = await this.find(model.id, id);
        const main = await this.mainOf(model.id);
        if (main?.id === row.id) {
            throw this.rootError(
                "pages.admin.aiModels.versions.errors.mainDelete",
            );
        }
        await this.prisma.$transaction([
            this.prisma.aiModelVersion.delete({ where: { id } }),
            // Свои значения настроек версии больше не нужны
            this.prisma.aiModelParam.deleteMany({
                where: { modelId: `${model.id}@${row.key}` },
            }),
            this.prisma.aiModelAdminParam.deleteMany({
                where: { modelId: `${model.id}@${row.key}` },
            }),
        ]);
        await this.refresh();
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private findModel(modelId: string): ModelDefinition {
        const model = getModel(modelId);
        if (!model) throw new NotFoundException();
        if (!model.slots) throw new BadRequestException("aiModels.noSlots");
        return model;
    }

    private async find(modelId: string, id: string): Promise<VersionRow> {
        const row = await this.prisma.aiModelVersion.findFirst({
            where: { id, modelId },
        });
        if (!row) throw new NotFoundException();
        return row;
    }

    /** Основная версия модели — первая по порядку */
    private mainOf(modelId: string) {
        return this.prisma.aiModelVersion.findFirst({
            where: { modelId },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            select: { id: true },
        });
    }

    private rootError(key: MessageKeyType) {
        return new ValidationException<SaveModelVersionDtoInput>({
            root: [{ message: this.i18n.t(key as never), type: "error" }],
        });
    }

    private data(body: SaveModelVersionDtoOutput) {
        const files = Object.fromEntries(
            Object.entries(body.files).filter(([, v]) => !!v?.trim()),
        );
        return {
            label: body.label,
            description: body.description || null,
            files: files as Prisma.InputJsonObject,
            settings: body.settings as Prisma.InputJsonObject,
            sourceUrl: body.sourceUrl || null,
        };
    }

    /**
     * Обязательный слот с файлом (у основной — все слоты: другие версии берут её файлы);
     * настройки — известные модели, значения в своих границах (min ≤ max, стандартное
     * значение подходит). Ошибки — полями формы
     */
    private validate(
        model: ModelDefinition,
        body: SaveModelVersionDtoOutput,
        main: boolean,
    ) {
        const errors: Record<string, MessageKeyType[]> = {};
        for (const name of LOADER_SLOTS) {
            const slot = model.slots?.[name];
            const file = body.files[name]?.trim();
            if (!slot && file) {
                errors[`files.${name}`] = ["form.aiParams.unknown"];
            }
            if (slot && (slot.required || main) && !file) {
                errors[`files.${name}`] = ["form.required"];
            }
        }
        const known = new Set((model.settings ?? []).map((d) => d.key));
        for (const key of Object.keys(body.settings)) {
            // Обучение — общее для модели (не у версии)
            if (!known.has(key as never) || isTrainingSettingKey(key)) {
                errors[`settings.${key}`] = ["form.aiParams.unknown"];
            }
        }
        const probe: WeightsVariant = {
            id: "probe",
            label: "",
            files: [],
            nodes: {},
            settings: body.settings,
        };
        for (const def of versionSettingDefs(model, probe)) {
            const own = body.settings[def.key as keyof typeof body.settings];
            if (!own) continue;
            if (
                def.min !== undefined &&
                def.max !== undefined &&
                def.min > def.max
            ) {
                errors[`settings.${def.key}`] = ["form.aiParams.invalid"];
            } else if (!isValidSettingValue(def, def.default)) {
                errors[`settings.${def.key}`] = ["form.aiParams.invalid"];
            }
        }
        if (Object.keys(errors).length) {
            throw new ValidationException<SaveModelVersionDtoInput>({
                fields: errors,
            });
        }
    }

    /** Запись → версия весов: ноды по слотам (пустой слот — файл основной версии) */
    private toVariant(
        model: ModelDefinition,
        row: VersionRow,
        main: SlotFiles,
    ): WeightsVariant {
        const own = asObject(row.files) as SlotFiles;
        const nodes: Record<string, WeightsNode> = {};
        const files: WeightsFile[] = [];
        for (const name of LOADER_SLOTS) {
            const slot = model.slots?.[name];
            if (!slot) continue;
            const file = own[name]?.trim() || main[name]?.trim();
            if (!file) continue;
            nodes[slot.node] = slot.make(file);
            files.push({
                folder: fileFolder(name, slot.folder, file),
                name: file,
            });
        }
        return {
            id: row.key,
            label: row.label,
            description: row.description ?? undefined,
            settings: asObject(row.settings),
            customId: row.id,
            sourceUrl: row.sourceUrl ?? undefined,
            files,
            nodes,
        };
    }
}
