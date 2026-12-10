import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import textApi from "@/modules/ai-models/registry/qwen-image-2-1/text-to-image-api.json";
import api from "@/modules/ai-models/registry/qwen-image-2-1/workflow-api.json";
import {
    qwenEditUpsampler,
    qwenTextUpsampler,
} from "@/modules/ai-models/registry/qwen-image-2-1/upsampler";

/**
 * Qwen-Image 2.1: фото по тексту — по шаблону ComfyUI «Qwen Image 2.1: Text to Image»
 * (подграф развёрнут в обычные ноды). Файлы в JSON — BF16 (другие версии весов подменяют
 * загрузчики 1/2/3, см. model.ts). 1 — модель, 2 — энкодер Qwen3-VL-8B (тип qwen_image),
 * 3 — VAE, 11 — QwenImage21Cache (KV-кэш, auto), 4 — TextEncodeQwenImage21 (промпт, негатив),
 * 6 — EmptyLatentImage (размер), 7 — KSampler (25 шагов, cfg 1, euler/simple — шаблон),
 * 8 — декодер, 9 — сохранение. LoRA встают между 1 и кэшем.
 */
export const qwenImage21TextWorkflow: ModelWorkflow = {
    api: textApi,
    // Вход негатива есть; по умолчанию cfg 1 — работает, только если поднять cfg
    supportsNegative: true,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        negativePrompt: { node: "4", input: "negative_prompt" },
        width: { node: "6", input: "width" },
        height: { node: "6", input: "height" },
        batchSize: { node: "6", input: "batch_size" },
        seed: { node: "7", input: "seed" },
    },
    settings: {
        steps: { node: "7", input: "steps" },
        cfg: { node: "7", input: "cfg" },
        sampler: { node: "7", input: "sampler_name" },
        scheduler: { node: "7", input: "scheduler" },
    },
    upsampler: qwenTextUpsampler,
    loraAfter: "1",
};

/**
 * Qwen-Image 2.1: правка по фото («Дополнить») — по шаблону «Qwen Image 2.1: Image Edit».
 * 10 — Load Image (референс 1), 4 — TextEncodeQwenImage21 с VAE: фото видит и энкодер,
 * и модель (images.image_1…, ужимаются до ≈1024² = 1 Мп, кратно 32 — в шаблоне 0 =
 * «как есть», у нас фото датасета бывают большими), выход 2 — латент по размеру первого
 * фото. Остальное — как в фото по тексту.
 */
export const qwenImage21EditWorkflow: ModelWorkflow = {
    api,
    supportsNegative: true,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        negativePrompt: { node: "4", input: "negative_prompt" },
        seed: { node: "7", input: "seed" },
    },
    settings: {
        steps: { node: "7", input: "steps" },
        cfg: { node: "7", input: "cfg" },
        sampler: { node: "7", input: "sampler_name" },
        scheduler: { node: "7", input: "scheduler" },
    },
    references: {
        loadNode: "10",
        target: { node: "4", input: (i) => `images.image_${i + 1}` },
        token: (i) => `Picture ${i + 1}`,
        max: 4,
    },
    upsampler: qwenEditUpsampler,
    loraAfter: "1",
};
