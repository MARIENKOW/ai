import { fibo2Dev } from "@/modules/ai-models/registry/fibo2-dev/model";
import { fibo2EditTurbo } from "@/modules/ai-models/registry/fibo2-edit-turbo/model";
import { florence2 } from "@/modules/ai-models/registry/florence-2/model";
import { flux3Klein } from "@/modules/ai-models/registry/flux3-klein/model";
import { flux2Dev } from "@/modules/ai-models/registry/flux-2-dev/model";
import { minimaxH3Image } from "@/modules/ai-models/registry/minimax-h3-image/model";
import { qwenImage21 } from "@/modules/ai-models/registry/qwen-image-2-1/model";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import { assertWorkflowBindings } from "@/modules/ai-models/registry/workflow";
import { zImageTurbo } from "@/modules/ai-models/registry/z-image-turbo/model";
import { zImage } from "@/modules/ai-models/registry/z-image/model";

/** Все модели платформы. Порядок = порядок в интерфейсе. */
export const AI_MODELS: readonly ModelDefinition[] = [
    zImageTurbo,
    zImage,
    flux3Klein,
    fibo2EditTurbo,
    minimaxH3Image,
    qwenImage21,
    fibo2Dev,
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
