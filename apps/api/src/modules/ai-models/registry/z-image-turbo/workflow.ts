import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/z-image-turbo/workflow-api.json";

/**
 * Z-Image Turbo: ноды из workflow-api.json (файлы в нём — GGUF Q8; другие версии весов
 * подменяют загрузчики 72/73/63, см. model.ts). 72 — Unet Loader, 73 — CLIP Loader (lumina2),
 * 63 — VAE, 69 — ModelSamplingAuraFlow (shift), 67/71 — промпт/негатив, 68 — размер,
 * 70 — KSampler, 9 — сохранение. По умолчанию cfg = 1: негатив не считается, пока cfg не выше 1.
 */
export const zImageTurboWorkflow: ModelWorkflow = {
    api,
    supportsNegative: true,
    inputs: {
        prompt: { node: "67", input: "text" },
        negativePrompt: { node: "71", input: "text" },
        width: { node: "68", input: "width" },
        height: { node: "68", input: "height" },
        batchSize: { node: "68", input: "batch_size" },
        seed: { node: "70", input: "seed" },
    },
    settings: {
        steps: { node: "70", input: "steps" },
        cfg: { node: "70", input: "cfg" },
        sampler: { node: "70", input: "sampler_name" },
        scheduler: { node: "70", input: "scheduler" },
        shift: { node: "69", input: "shift" },
    },
};
