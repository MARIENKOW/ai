import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import api from "@/modules/ai-models/registry/florence-2/workflow-api.json";

/**
 * Florence-2-large-PromptGen v2.0 (нода kijai ComfyUI-Florence2): описание фото.
 * 1 — Load Image (имя файла после /upload/image), 2 — DownloadAndLoadFlorence2Model (fp16),
 * 3 — Florence2Run (task, keep_model_loaded: true — модель остаётся в памяти между фото,
 * do_sample: false — одно фото → один и тот же текст), 4 — Preview as Text (текст в истории).
 */
export const florence2Workflow: ModelWorkflow = {
    api,
    // Не генерирует картинки — негатива нет
    supportsNegative: false,
    inputs: {
        image: { node: "1", input: "image" },
        task: { node: "3", input: "task" },
    },
    settings: {
        maxTokens: { node: "3", input: "max_new_tokens" },
        numBeams: { node: "3", input: "num_beams" },
        doSample: { node: "3", input: "do_sample" },
    },
    describeTasks: {
        // Подробная подпись обычными фразами — для обучения LoRA
        caption: "detailed_caption",
        // Смешанный формат PromptGen (фразы + теги) — ближе к промпту для генерации
        prompt: "prompt_gen_mixed_caption",
    },
};
