import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/flux3-klein/workflow-api.json";
import textApi from "@/modules/ai-models/registry/flux3-klein/text-to-image-api.json";
import {
    kleinEditUpsampler,
    kleinTextUpsampler,
} from "@/modules/ai-models/registry/flux3-klein/upsampler";

/**
 * FLUX 3 Image Klein (distilled): правка по фото — «Дополнить» (файлы в JSON — INT8;
 * другие версии весов подменяют загрузчики 1/2/3 в обоих воркфлоу, см. model.ts).
 * По шаблону ComfyUI «FLUX 3 Image Klein Distilled: Image Edit» без расширителя промпта
 * (на Mac 24 ГБ расширитель Qwen3.5-9B уводит в подкачку). 1 — модель, 2 — энкодер
 * Qwen3-VL-4B INT8 (тип flux3), 3 — VAE FLUX.2, 4 — промпт, 11 — Load Image (референс 0),
 * 17 — ReferenceMultiLatent (референсы images.image0…, размер ≈1 Мп в пропорциях референса),
 * 32 — пустой негатив, 7 — KSampler (16 шагов, cfg 1), 9 — сохранение.
 */
export const flux3KleinWorkflow: ModelWorkflow = {
    api,
    // Негатив обнулён (ConditioningZeroOut, нода 32) — в правке не используется
    supportsNegative: false,
    inputs: {
        prompt: { node: "4", input: "text" },
        seed: { node: "7", input: "seed" },
    },
    settings: {
        steps: { node: "7", input: "steps" },
        cfg: { node: "7", input: "cfg" },
        sampler: { node: "7", input: "sampler_name" },
        scheduler: { node: "7", input: "scheduler" },
        referenceMegapixels: { node: "17", input: "resolution.megapixels" },
    },
    references: {
        loadNode: "11",
        target: { node: "17", input: (i) => `images.image${i}` },
        token: (i) => `<ref_image_${i}>`,
        max: 4,
    },
    // Расширитель промпта (настройка «upsampler») — видит и фото-референсы
    upsampler: kleinEditUpsampler,
};

/**
 * FLUX 3 Image Klein (distilled): фото по тексту — без референсов.
 * По шаблону ComfyUI «FLUX 3 Image Klein Distilled: Text to Image» без расширителя промпта
 * (подграф развёрнут в обычные ноды). 1 — модель, 2 — энкодер Qwen3-VL-4B INT8, 3 — VAE FLUX.2,
 * 4 — промпт, 5 — пустой негатив, 6 — EmptyFlux2LatentImage (размер), 7 — KSampler
 * (16 шагов, cfg 1), 8 — декодер, 9 — сохранение.
 */
export const flux3KleinTextWorkflow: ModelWorkflow = {
    api: textApi,
    // Нода 5 — настоящий негатив; по умолчанию cfg = 1 — работает, только если поднять cfg
    supportsNegative: true,
    inputs: {
        prompt: { node: "4", input: "text" },
        negativePrompt: { node: "5", input: "text" },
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
    // Расширитель промпта (настройка «upsampler»)
    upsampler: kleinTextUpsampler,
};
