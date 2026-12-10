import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@/generated/prisma";
import { ValidationException } from "@/common/exception/validation.exception";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminActor } from "@/modules/auth/auth.type";
import { getModel } from "@/modules/ai-models/registry";
import {
    loraFamilyOf,
    supportsLoras,
} from "@/modules/ai-models/registry/types";
import {
    LoraTriggerDto,
    ModelLoraDto,
    ModelLoraFilesDto,
} from "@myorg/shared/dto";
import {
    SaveModelLoraDtoInput,
    SaveModelLoraDtoOutput,
} from "@myorg/shared/form";

type ModelLoraRow = Prisma.ModelLoraGetPayload<object>;

/** Папка LoRA в ComfyUI (вместе с доп. папками из extra_model_paths.yaml) */
const COMFY_LORAS_FOLDER = "loras";

/**
 * Имя файла для сравнения: ComfyUI на Windows отдаёт «папка\\файл», мы храним «папка/файл»
 */
export const normalizeLoraFile = (name: string): string =>
    name.replace(/\\/g, "/").replace(/^\/+/, "");

const asTriggers = (value: unknown): LoraTriggerDto[] =>
    Array.isArray(value)
        ? value.flatMap((v) => {
              const o = v as { word?: unknown; note?: unknown } | null;
              return o && typeof o.word === "string" && o.word.trim()
                  ? [
                        {
                            word: o.word,
                            note:
                                typeof o.note === "string" && o.note.trim()
                                    ? o.note
                                    : null,
                        },
                    ]
                  : [];
          })
        : [];

/**
 * Загруженные LoRA: файл лежит в папке LoRA ComfyUI, здесь — описание (название, сила,
 * триггер-слова с заметками, ссылка). По семействам моделей: добавили на странице Krea 2
 * Turbo — видна и у Krea 2 Raw. Список видят все админы, менять — SUPERADMIN.
 * Файла может ещё не быть — тогда fileExists = false (в генерации выбрать нельзя).
 */
@Injectable()
export class ModelLorasService {
    constructor(
        private prisma: PrismaService,
        private comfy: ComfyUiService,
    ) {}

    async list(modelId: string): Promise<ModelLoraDto[]> {
        const family = this.familyOf(modelId);
        const [rows, files] = await Promise.all([
            this.prisma.modelLora.findMany({
                where: { family },
                orderBy: { name: "asc" },
            }),
            this.comfyFiles(),
        ]);
        return rows.map((r) => this.map(r, files));
    }

    /** Файлы в папках LoRA ComfyUI — для выбора при добавлении; ComfyUI не ответил — null */
    /** Файлы папок LoRA ComfyUI — с путём на диске и размером (для выбора в окне) */
    async files(modelId: string): Promise<ModelLoraFilesDto> {
        this.familyOf(modelId);
        try {
            const list = await this.comfy.listModelFiles(COMFY_LORAS_FOLDER);
            return {
                files: list.sort((a, b) => a.name.localeCompare(b.name)),
            };
        } catch {
            return { files: null };
        }
    }

    async create(
        actor: AdminActor,
        modelId: string,
        body: SaveModelLoraDtoOutput,
    ): Promise<ModelLoraDto> {
        const family = this.familyOf(modelId);
        await this.assertFileFree(family, body.file);
        const row = await this.prisma.modelLora.create({
            data: {
                family,
                ...this.data(body),
                createdById: actor.admin.id,
            },
        });
        return this.map(row, await this.comfyFiles());
    }

    async update(
        modelId: string,
        id: string,
        body: SaveModelLoraDtoOutput,
    ): Promise<ModelLoraDto> {
        const family = this.familyOf(modelId);
        await this.find(family, id);
        await this.assertFileFree(family, body.file, id);
        const row = await this.prisma.modelLora.update({
            where: { id },
            data: this.data(body),
        });
        return this.map(row, await this.comfyFiles());
    }

    /** Удаляется только описание — файл в ComfyUI остаётся */
    async delete(modelId: string, id: string): Promise<void> {
        const family = this.familyOf(modelId);
        await this.find(family, id);
        await this.prisma.modelLora.delete({ where: { id } });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /** Семейство модели; модель не из реестра — 404, не генерирует картинки — 400 */
    private familyOf(modelId: string): string {
        const model = getModel(modelId);
        if (!model) throw new NotFoundException();
        if (!supportsLoras(model)) {
            throw new BadRequestException("aiModels.lorasNotSupported");
        }
        return loraFamilyOf(model);
    }

    private async find(family: string, id: string): Promise<ModelLoraRow> {
        const row = await this.prisma.modelLora.findFirst({
            where: { id, family },
        });
        if (!row) throw new NotFoundException();
        return row;
    }

    /** Один файл — одна LoRA в семействе (иначе в выборе были бы дубли) */
    private async assertFileFree(
        family: string,
        file: string,
        exceptId?: string,
    ): Promise<void> {
        const taken = await this.prisma.modelLora.count({
            where: {
                family,
                file: normalizeLoraFile(file),
                ...(exceptId && { id: { not: exceptId } }),
            },
        });
        if (taken > 0) {
            throw new ValidationException<SaveModelLoraDtoInput>({
                fields: { file: ["form.modelLora.file.exists"] },
            });
        }
    }

    private data(body: SaveModelLoraDtoOutput) {
        return {
            file: normalizeLoraFile(body.file),
            name: body.name,
            note: body.note || null,
            strength: body.strength,
            triggers: body.triggers.map((t) => ({
                word: t.word,
                note: t.note || null,
            })) as Prisma.InputJsonArray,
            sourceUrl: body.sourceUrl || null,
        };
    }

    /** Файлы LoRA, которые видит ComfyUI (имена приведены к «папка/файл»); не ответил — null */
    private async comfyFiles(): Promise<Set<string> | null> {
        try {
            const list = await this.comfy.listModels(COMFY_LORAS_FOLDER);
            return new Set(list.map(normalizeLoraFile));
        } catch {
            return null;
        }
    }

    private map(r: ModelLoraRow, files: Set<string> | null): ModelLoraDto {
        return {
            id: r.id,
            family: r.family,
            file: r.file,
            name: r.name,
            note: r.note,
            strength: r.strength,
            triggers: asTriggers(r.triggers),
            sourceUrl: r.sourceUrl,
            fileExists: files ? files.has(r.file) : null,
            createdAt: r.createdAt.toISOString(),
            updatedAt: r.updatedAt.toISOString(),
        };
    }
}
