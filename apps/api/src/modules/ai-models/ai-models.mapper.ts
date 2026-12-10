import {
    AiCapability,
    AiModelDto,
    AiModelSlotDto,
    AiModelWeightsDto,
} from "@myorg/shared/dto";
import { slotFilesOf } from "@/modules/ai-models/model-versions.service";
import {
    isAuxiliaryModel,
    LOADER_SLOTS,
    loraFamilyOf,
    supportsLoras,
    ModelDefinition,
    WeightsVariant,
} from "@/modules/ai-models/registry/types";
import {
    connectedCapabilities,
    negativeWorks,
    settingAppliesTo,
    settingDefs,
    workflowFor,
} from "@/modules/ai-models/registry/workflow";

/** Какие файлы есть в ComfyUI: папка → имена; null — ComfyUI не спрашивали / не ответил */
export type DownloadedFiles = Map<string, Set<string>> | null;

const mapWeights = (
    model: ModelDefinition,
    variant: WeightsVariant,
    downloaded: DownloadedFiles,
): AiModelWeightsDto => ({
    id: variant.id,
    label: variant.label,
    description: variant.description ?? null,
    customId: variant.customId ?? null,
    settings: { ...(variant.settings ?? {}) },
    slotFiles: slotFilesOf(model, variant),
    sourceUrl: variant.sourceUrl ?? null,
    downloaded:
        variant.autoDownload || !downloaded || variant.files.length === 0
            ? null
            : variant.files.every((f) => downloaded.get(f.folder)?.has(f.name)),
    autoDownload: !!variant.autoDownload,
    checkable: variant.files.length > 0,
});

export const mapAiModel = (
    model: ModelDefinition,
    enabled: boolean,
    defaultFor: AiCapability[],
    downloaded: DownloadedFiles = null,
    /** Версия весов по умолчанию для всех (SUPERADMIN); нет — основная */
    defaultWeights: string | null = model.weights[0]?.id ?? null,
): AiModelDto => {
    const connectedFor = connectedCapabilities(model);
    return {
        id: model.id,
        name: model.name,
        description: model.description,
        strengths: [...model.strengths],
        capabilities: [...model.capabilities],
        slots: LOADER_SLOTS.flatMap((name): AiModelSlotDto[] => {
            const slot = model.slots?.[name];
            return slot
                ? [{ name, folder: slot.folder, required: !!slot.required }]
                : [];
        }),
        loraFamily: loraFamilyOf(model),
        lorasSupported: supportsLoras(model),
        auxiliary: isAuxiliaryModel(model),
        connected: connectedFor.length > 0,
        connectedFor,
        // Негатив есть только в «Фото по тексту» и работает при cfg > 1
        supportsNegative: negativeWorks(model, "TEXT_TO_IMAGE"),
        negativeInput: !!workflowFor(model, "TEXT_TO_IMAGE")?.supportsNegative,
        weights: model.weights.map((w) => mapWeights(model, w, downloaded)),
        defaultWeights,
        // Общие настройки модели; свои значения версий — в weights[].settings
        settings: settingDefs(model, null).map((def) => ({
            key: def.key,
            kind: def.kind,
            default: def.default,
            min: def.min ?? null,
            max: def.max ?? null,
            step: def.step ?? null,
            options: def.options ? [...def.options] : null,
            lockedByDefault: !!def.lockedByDefault,
            appliesTo: settingAppliesTo(model, def.key),
            filesReady:
                !def.requiresFiles?.length || !downloaded
                    ? null
                    : def.requiresFiles.every((f) =>
                          downloaded.get(f.folder)?.has(f.name),
                      ),
        })),
        enabled,
        defaultFor,
    };
};
