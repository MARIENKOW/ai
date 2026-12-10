import { fibo2Dev } from "@/modules/ai-models/registry/fibo2-dev/model";
import { fibo2EditTurbo } from "@/modules/ai-models/registry/fibo2-edit-turbo/model";
import { florence2 } from "@/modules/ai-models/registry/florence-2/model";
import { qwen3VlCaption } from "@/modules/ai-models/registry/qwen3-vl-caption/model";
import { flux3Klein } from "@/modules/ai-models/registry/flux3-klein/model";
import { flux2Dev } from "@/modules/ai-models/registry/flux-2-dev/model";
import { krea2Turbo } from "@/modules/ai-models/registry/krea2-turbo/model";
import { mossImage } from "@/modules/ai-models/registry/moss-image/model";
import { minimaxH3Image } from "@/modules/ai-models/registry/minimax-h3-image/model";
import { qwenImage21 } from "@/modules/ai-models/registry/qwen-image-2-1/model";
import { qwenImage21Turbo } from "@/modules/ai-models/registry/qwen-image-2-1-turbo/model";
import {
    ModelDefinition,
    WeightsVariant,
} from "@/modules/ai-models/registry/types";
import { assertWorkflowBindings } from "@/modules/ai-models/registry/workflow";
import { zImageTurbo } from "@/modules/ai-models/registry/z-image-turbo/model";
import { zImage } from "@/modules/ai-models/registry/z-image/model";

/** Все модели платформы. Порядок = порядок в интерфейсе. */
export const AI_MODELS: readonly ModelDefinition[] = [
    zImageTurbo,
    zImage,
    flux3Klein,
    fibo2EditTurbo,
    mossImage,
    krea2Turbo,
    minimaxH3Image,
    qwenImage21,
    qwenImage21Turbo,
    fibo2Dev,
    flux2Dev,
    qwen3VlCaption,
    florence2,
];

const byId = new Map<string, ModelDefinition>();
for (const model of AI_MODELS) {
    if (byId.has(model.id)) {
        throw new Error(`Реестр моделей: повторяется id "${model.id}"`);
    }
    assertWorkflowBindings(model);
    byId.set(model.id, model);
}

/**
 * Версии весов моделей со слотами (ai_model_versions). Их грузит ModelVersionsService
 * (при старте, после правки и периодически — у исполнителя задач тоже)
 */
const custom = new Map<string, readonly WeightsVariant[]>();
const hydrated = new Map<string, ModelDefinition>();

/** Заменить версии весов из базы у всех моделей */
export function setCustomVersions(
    versions: Map<string, readonly WeightsVariant[]>,
): void {
    custom.clear();
    hydrated.clear();
    for (const [modelId, list] of versions) custom.set(modelId, list);
}

/** Модель как в коде — без версий из базы (для сборки версий) */
export const getRegistryModel = (id: string): ModelDefinition | undefined =>
    byId.get(id);

/** Модель с версиями весов: у моделей со слотами — из базы (по порядку), иначе — из кода */
export const getModel = (id: string): ModelDefinition | undefined => {
    const base = byId.get(id);
    if (!base) return undefined;
    const versions = custom.get(id);
    if (!base.slots || !versions?.length) return base;
    let model = hydrated.get(id);
    if (!model) {
        model = { ...base, weights: versions };
        hydrated.set(id, model);
    }
    return model;
};

/** Все модели (с версиями весов из базы) — порядок как в AI_MODELS */
export const allModels = (): ModelDefinition[] =>
    AI_MODELS.map((m) => getModel(m.id)!);
