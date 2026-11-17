import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/flux3-klein/workflow-api.json";

/**
 * FLUX 3 Image Klein (distilled, INT8): правка по фото — «Дополнить».
 * По шаблону ComfyUI «FLUX 3 Image Klein Distilled: Image Edit» без расширителя промпта
 * (на Mac 24 ГБ расширитель Qwen3.5-9B уводит в подкачку). 1 — модель, 2 — энкодер
 * Qwen3-VL-4B INT8 (тип flux3), 3 — VAE FLUX.2, 4 — промпт, 11 — Load Image (референс 0),
 * 17 — ReferenceMultiLatent (референсы images.image0…, размер ≈1 Мп в пропорциях референса),
 * 32 — пустой негатив, 7 — KSampler (16 шагов, cfg 1), 9 — сохранение.
 */
export const flux3KleinWorkflow: ModelWorkflow = {
    api,
    // distilled, cfg 1 — негатив не используется
    supportsNegative: false,
    inputs: {
        prompt: { node: "4", input: "text" },
        seed: { node: "7", input: "seed" },
        steps: { node: "7", input: "steps" },
    },
    references: {
        loadNode: "11",
        target: { node: "17", input: (i) => `images.image${i}` },
        token: (i) => `<ref_image_${i}>`,
        max: 4,
    },
};
