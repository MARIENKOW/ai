import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/fibo2-edit-turbo/workflow-api.json";

/**
 * Bria Fibo 2.0 Edit Turbo: правка по фото — «Дополнить» (файлы в JSON — INT8;
 * другие версии весов подменяют загрузчики 1/2/3, см. model.ts).
 * По шаблону ComfyUI «Fibo 2.0: Image Edit (Turbo)» без расширителя промпта.
 * 1 — модель, 2 — энкодер Qwen3-VL-4B INT8 (тип fibo2, общий с FLUX 3 Klein), 3 — VAE FLUX.2,
 * 4 — TextEncodeFibo2 (промпт, негатив, референсы images.image_1…, размер 0 = как у референса ≈1 Мп),
 * 10 — Load Image (референс 1), 5 — KSampler (4 шага, cfg 1), 7 — сохранение.
 * С одним референсом правка идёт «пиксель в пиксель» — лучше для смены одежды/фона, чем позы.
 */
export const fibo2EditTurboWorkflow: ModelWorkflow = {
    api,
    // Вход negative_prompt есть; по умолчанию cfg = 1 — работает, только если поднять cfg
    supportsNegative: true,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        negativePrompt: { node: "4", input: "negative_prompt" },
        seed: { node: "5", input: "seed" },
    },
    settings: {
        steps: { node: "5", input: "steps" },
        cfg: { node: "5", input: "cfg" },
        sampler: { node: "5", input: "sampler_name" },
        scheduler: { node: "5", input: "scheduler" },
    },
    references: {
        loadNode: "10",
        target: { node: "4", input: (i) => `images.image_${i + 1}` },
        token: (i) => `<image_${i + 1}>`,
        max: 4,
    },
};
