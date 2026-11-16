import { florence2 } from "@/modules/ai-models/registry/florence-2/model";
import { flux2Dev } from "@/modules/ai-models/registry/flux-2-dev/model";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import { assertWorkflowBindings } from "@/modules/ai-models/registry/workflow";
import { zImageTurbo } from "@/modules/ai-models/registry/z-image-turbo/model";
import { zImage } from "@/modules/ai-models/registry/z-image/model";

/** Все модели платформы. Порядок = порядок в интерфейсе. */
export const AI_MODELS: readonly ModelDefinition[] = [
    zImageTurbo,
    zImage,
    flux2Dev,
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

export const getModel = (id: string): ModelDefinition | undefined =>
    byId.get(id);
