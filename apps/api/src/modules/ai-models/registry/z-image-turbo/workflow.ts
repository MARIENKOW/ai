import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/z-image-turbo/workflow-api.json";

/**
 * Z-Image Turbo (GGUF Q8): ноды из workflow-api.json.
 * 72 — Unet Loader (GGUF), 73 — CLIPLoader (GGUF, lumina2), 63 — VAE,
 * 67/71 — промпт/негатив, 68 — размер, 70 — KSampler, 9 — сохранение.
 * У Turbo cfg = 1: негативный промпт фактически не влияет, но привязан для единообразия.
 */
export const zImageTurboWorkflow: ModelWorkflow = {
    api,
    // cfg = 1 (дистиллированная) — негативный промпт не используется
    supportsNegative: false,
    inputs: {
        prompt: { node: "67", input: "text" },
        negativePrompt: { node: "71", input: "text" },
        width: { node: "68", input: "width" },
        height: { node: "68", input: "height" },
        batchSize: { node: "68", input: "batch_size" },
        seed: { node: "70", input: "seed" },
        steps: { node: "70", input: "steps" },
    },
};
