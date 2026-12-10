import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/qwen3-vl-caption/workflow-api.json";
import instructions from "@/modules/ai-models/registry/qwen3-vl-caption/instructions.json";

/**
 * Qwen3-VL 8B: описание фото встроенными нодами ComfyUI (свой узел не нужен).
 * 1 — Load Image, 2 — CLIPLoader (тип stable_diffusion — модель грузится как обычная
 * «картинка + текст», а не энкодер генератора), 4 — TextGenerate (фото + инструкция режима;
 * temperature 0,4 и seed 0 — одно фото → один и тот же текст), 5 — Preview as Text.
 */
export const qwen3VlCaptionWorkflow: ModelWorkflow = {
    api,
    // Не генерирует картинки — негатива нет
    supportsNegative: false,
    inputs: {
        image: { node: "1", input: "image" },
        // Режим — это инструкция модели (см. describeTasks)
        task: { node: "4", input: "prompt" },
    },
    settings: {
        maxTokens: { node: "4", input: "max_length" },
    },
    describeTasks: {
        // Подробная подпись обычными фразами — для обучения LoRA
        caption: instructions.caption,
        // Промпт, который воссоздаст фото, — для генерации
        prompt: instructions.prompt,
    },
};
