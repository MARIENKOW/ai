import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/z-image/workflow-api.json";

/**
 * Z-Image (base, GGUF Q8): ноды из workflow-api.json (по примеру jayn7/Z-Image-GGUF).
 * 9 — Unet Loader (GGUF) z_image-Q8_0, 7 — CLIPLoader (GGUF, lumina2; общий с Turbo),
 * 4 — VAE (общий), 11 — ModelSamplingAuraFlow (shift 3), 8/3 — промпт/негатив,
 * 5 — размер, 10 — KSampler (25 шагов, cfg 4, res_multistep), 18 — сохранение.
 * Недистиллированная: cfg 4 — негативный промпт работает.
 */
export const zImageWorkflow: ModelWorkflow = {
    api,
    supportsNegative: true,
    inputs: {
        prompt: { node: "8", input: "text" },
        negativePrompt: { node: "3", input: "text" },
        width: { node: "5", input: "width" },
        height: { node: "5", input: "height" },
        batchSize: { node: "5", input: "batch_size" },
        seed: { node: "10", input: "seed" },
        steps: { node: "10", input: "steps" },
    },
};
