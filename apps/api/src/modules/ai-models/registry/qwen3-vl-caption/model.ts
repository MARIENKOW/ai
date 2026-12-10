import { loaderSlots } from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import { qwen3VlCaptionWorkflow } from "@/modules/ai-models/registry/qwen3-vl-caption/workflow";

export const qwen3VlCaption = defineModel({
    id: "qwen3-vl-caption",
    name: "Qwen3-VL 8B",
    description:
        "Qwen3-VL 8B Instruct (Qwen / Alibaba): подробные подписи к фото для обучения LoRA и промпт по фото. Точнее и послушнее Florence-2, но медленнее.",
    strengths: [
        "Подробно и точно описывает фото",
        "Слушается инструкции: подпись или промпт",
        "Тот же файл, что энкодер Qwen-Image 2.1 — качать не нужно",
    ],
    capabilities: ["CAPTION"],
    license: "Apache 2.0",
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ clip: "2" }, "stable_diffusion"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        {
            // Подпись — абзац (≈150–300 токенов); больше 2048 не бывает нужно
            key: "maxTokens",
            kind: "int",
            default: 512,
            min: 64,
            max: 2048,
        },
    ],
    workflows: { CAPTION: qwen3VlCaptionWorkflow },
});
