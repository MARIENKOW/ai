import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import textApi from "@/modules/ai-models/registry/fibo2-dev/text-to-image-api.json";
import api from "@/modules/ai-models/registry/fibo2-dev/workflow-api.json";

/**
 * Bria Fibo 2.0 Dev (полная, без дистилляции): фото по тексту. Тот же граф, что у правки из
 * шаблона ComfyUI «Fibo 2.0 Dev: Image Edit», но без фото-образцов: TextEncodeFibo2 сам
 * выдаёт пустой латент нужного размера. Файлы в JSON — BF16 (другие версии весов подменяют
 * загрузчики 1/2/3, см. model.ts). 1 — модель, 2 — энкодер Qwen3-VL-4B (тип fibo2),
 * 3 — VAE FLUX.2, 4 — TextEncodeFibo2 (промпт — текст или JSON VGL, негатив, размер),
 * 7 — KSampler (50 шагов, cfg 5 — как у авторов), 8 — декодер, 9 — сохранение.
 */
export const fibo2DevTextWorkflow: ModelWorkflow = {
    api: textApi,
    // Негатив — настоящий (cfg 5): пустой — «нулевая» подпись, на которой учили CFG
    supportsNegative: true,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        negativePrompt: { node: "4", input: "negative_prompt" },
        width: { node: "4", input: "width" },
        height: { node: "4", input: "height" },
        batchSize: { node: "4", input: "batch_size" },
        seed: { node: "7", input: "seed" },
    },
    settings: {
        steps: { node: "7", input: "steps" },
        cfg: { node: "7", input: "cfg" },
        sampler: { node: "7", input: "sampler_name" },
        scheduler: { node: "7", input: "scheduler" },
    },
    loraAfter: "1",
};

/**
 * Fibo 2.0 Dev: правка по фото («Дополнить») — по шаблону «Fibo 2.0 Dev: Image Edit» без
 * расширителя промпта. Как Fibo Edit Turbo, только модель Dev: 50 шагов, cfg 5 — чище, но
 * дольше. 10 — Load Image (референс 1), 4 — TextEncodeFibo2 (референсы images.image_1…,
 * размер 0 = как у первого фото ≈1 Мп), остальные ноды — как в фото по тексту.
 */
export const fibo2DevEditWorkflow: ModelWorkflow = {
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
        token: (i) => `<image_${i + 1}>`,
        max: 4,
    },
    loraAfter: "1",
};
