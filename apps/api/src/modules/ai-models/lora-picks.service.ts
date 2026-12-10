import { Injectable, NotFoundException } from "@nestjs/common";
import { ValidationException } from "@/common/exception/validation.exception";
import { ComfyUiService } from "@/infrastructure/comfyui/comfyui.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminActor } from "@/modules/auth/auth.type";
import { getModel } from "@/modules/ai-models/registry";
import {
    loraFamilyOf,
    ModelDefinition,
} from "@/modules/ai-models/registry/types";
import { workflowFor } from "@/modules/ai-models/registry/workflow";
import { normalizeLoraFile } from "@/modules/ai-models/model-loras.service";
import { personaAccessWhere } from "@/modules/persona/persona.access";
import { AiCapability, LoraOptionDto, LoraTriggerDto } from "@myorg/shared/dto";
import { LoraFile, LoraPick } from "@myorg/shared/form";

/** Обученная LoRA: чекпоинты нужны для выбора файла */
const trainedSelect = {
    id: true,
    name: true,
    note: true,
    baseModelId: true,
    triggerWord: true,
    selectedStep: true,
    strength: true,
    personaId: true,
    persona: { select: { name: true } },
    checkpoints: { select: { step: true, file: true } },
} as const;

type Trained = {
    id: string;
    name: string;
    note: string | null;
    baseModelId: string;
    triggerWord: string;
    selectedStep: number | null;
    strength: number;
    personaId: string;
    persona: { name: string };
    checkpoints: { step: number; file: string }[];
};

/** Файл обученной LoRA: выбранный чекпоинт, иначе последний (самый большой шаг) */
const trainedFile = (l: Trained): string | null => {
    const sorted = [...l.checkpoints].sort((a, b) => a.step - b.step);
    const picked =
        (l.selectedStep !== null &&
            sorted.find((c) => c.step === l.selectedStep)) ||
        sorted.at(-1);
    return picked?.file ?? null;
};

const asTriggers = (value: unknown): LoraTriggerDto[] =>
    Array.isArray(value)
        ? value.flatMap((v) => {
              const o = v as { word?: unknown; note?: unknown } | null;
              return o && typeof o.word === "string" && o.word.trim()
                  ? [
                        {
                            word: o.word,
                            note: typeof o.note === "string" ? o.note : null,
                        },
                    ]
                  : [];
          })
        : [];

/**
 * LoRA в генерации и «Дополнить»: какие можно выбрать для модели (загруженные семейства +
 * обученные этой персоны с тем же семейством) и снимок выбранных для задачи (файл и сила).
 * Загруженные и обученные выглядят одинаково (LoraOptionDto)
 */
@Injectable()
export class LoraPicksService {
    constructor(
        private prisma: PrismaService,
        private comfy: ComfyUiService,
    ) {}

    /** Список для окна выбора; модель без LoRA (нет loraAfter) — пусто */
    async options(
        actor: AdminActor,
        personaId: string,
        modelId: string,
        capability: AiCapability,
    ): Promise<LoraOptionDto[]> {
        const model = this.model(modelId);
        if (!workflowFor(model, capability)?.loraAfter) return [];
        const family = loraFamilyOf(model);
        const [uploaded, trained, files] = await Promise.all([
            this.prisma.modelLora.findMany({
                where: { family },
                orderBy: { name: "asc" },
            }),
            this.trained(actor, personaId, family),
            this.comfyFiles(),
        ]);
        const has = (file: string | null) =>
            !file ? false : !files || files.has(normalizeLoraFile(file));

        return [
            // Сначала обученные этой персоны — их выбирают чаще всего
            ...trained.map((l): LoraOptionDto => {
                const file = trainedFile(l);
                return {
                    kind: "PERSONA",
                    id: l.id,
                    name: l.name,
                    note: l.note,
                    strength: l.strength,
                    triggers: [{ word: l.triggerWord, note: null }],
                    personaId: l.personaId,
                    personaName: l.persona.name,
                    available: !!file && has(file),
                    reason: !file
                        ? "noCheckpoint"
                        : has(file)
                          ? null
                          : "noFile",
                };
            }),
            ...uploaded.map(
                (l): LoraOptionDto => ({
                    kind: "MODEL",
                    id: l.id,
                    name: l.name,
                    note: l.note,
                    strength: l.strength,
                    triggers: asTriggers(l.triggers),
                    personaId: null,
                    personaName: null,
                    available: has(l.file),
                    reason: has(l.file) ? null : "noFile",
                }),
            ),
        ];
    }

    /**
     * Снимок выбранных LoRA для задачи: файл (у обученной — выбранный чекпоинт) и сила.
     * Нельзя выбрать (не того семейства, нет файла, нет чекпоинта) — ошибка поля loras
     */
    async resolve(
        actor: AdminActor,
        personaId: string,
        modelId: string,
        capability: AiCapability,
        picks: LoraPick[],
    ): Promise<LoraFile[]> {
        if (picks.length === 0) return [];
        const options = await this.options(
            actor,
            personaId,
            modelId,
            capability,
        );
        const byKey = new Map(options.map((o) => [`${o.kind}:${o.id}`, o]));
        const files = await this.filesOf(picks);
        return picks.map((pick) => {
            const option = byKey.get(`${pick.kind}:${pick.id}`);
            const file = files.get(`${pick.kind}:${pick.id}`);
            if (!option || !option.available || !file) {
                throw new ValidationException<Record<string, unknown>>({
                    fields: { loras: ["form.generate.loraUnavailable"] },
                });
            }
            return { ...pick, name: option.name, file };
        });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    private model(modelId: string): ModelDefinition {
        const model = getModel(modelId);
        if (!model) throw new NotFoundException();
        return model;
    }

    /** Обученные LoRA этой персоны (доступной актору) того же семейства */
    private async trained(
        actor: AdminActor,
        personaId: string,
        family: string,
    ): Promise<Trained[]> {
        const rows = await this.prisma.lora.findMany({
            where: { personaId, persona: personaAccessWhere(actor, personaId) },
            select: trainedSelect,
            orderBy: { createdAt: "desc" },
        });
        return rows.filter((l) => {
            const base = getModel(l.baseModelId);
            return !!base && loraFamilyOf(base) === family;
        });
    }

    /** Файлы выбранных LoRA (обученные — выбранный чекпоинт) */
    private async filesOf(picks: LoraPick[]): Promise<Map<string, string>> {
        const ids = (kind: LoraPick["kind"]) =>
            picks.filter((p) => p.kind === kind).map((p) => p.id);
        const [uploaded, trained] = await Promise.all([
            this.prisma.modelLora.findMany({
                where: { id: { in: ids("MODEL") } },
                select: { id: true, file: true },
            }),
            this.prisma.lora.findMany({
                where: { id: { in: ids("PERSONA") } },
                select: trainedSelect,
            }),
        ]);
        const map = new Map<string, string>();
        for (const l of uploaded) map.set(`MODEL:${l.id}`, l.file);
        for (const l of trained) {
            const file = trainedFile(l);
            if (file) map.set(`PERSONA:${l.id}`, file);
        }
        return map;
    }

    /** Файлы LoRA, которые видит ComfyUI; не ответил — null (не проверяем) */
    private async comfyFiles(): Promise<Set<string> | null> {
        try {
            const list = await this.comfy.listModels("loras");
            return new Set(list.map(normalizeLoraFile));
        } catch {
            return null;
        }
    }
}
