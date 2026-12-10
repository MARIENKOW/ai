import {
    cfgSetting,
    samplerSetting,
    schedulerSetting,
    stepsSetting,
    trainingSettings,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import {
    MINIMAX_UPSAMPLER_FILE,
    minimaxH3ImageEditWorkflow,
    minimaxH3ImageTextWorkflow,
} from "@/modules/ai-models/registry/minimax-h3-image/workflow";

export const minimaxH3Image = defineModel({
    id: "minimax-h3-image",
    name: "MiniMax H3-Image",
    description:
        "№1 среди открытых моделей и в генерации, и в правке (нояб. 2026): 33.1B, 6 шагов, до 16 референсов, до 4K. Только для рабочей машины (A6000).",
    strengths: [
        "Лучшая открытая модель (генерация и правка)",
        "До 16 референсов",
        "До ≈16 Мп за один проход",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT", "LORA_TRAINING"],
    license:
        "MiniMax-H3-Image Community License: исключает США и ЕС, порог $1M выручки",
    // Файлы и значения — из шаблонов ComfyUI «MiniMax H3 Image» (Comfy-Org/MiniMax-H3-Image,
    // энкодер — Comfy-Org/MiniMax-H3). Полная BF16 (≈135 ГБ) не влезает и в A6000 — не заводим
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "minimax"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Шаблон: 6 шагов, cfg 1
        stepsSetting(6, { min: 1, max: 30 }),
        cfgSetting(1, { min: 1, max: 5 }),
        samplerSetting("euler"),
        schedulerSetting("simple"),
        {
            // Расширитель промпта (Qwen3.5-9B w4a8, 7,3 ГБ): в шаблонах включён
            key: "upsampler",
            kind: "boolean",
            default: true,
            requiresFiles: [MINIMAX_UPSAMPLER_FILE],
        },
        // Обучение LoRA персоны (AI-Toolkit) — только A6000 (33B)
        ...trainingSettings(),
    ],
    workflows: {
        TEXT_TO_IMAGE: minimaxH3ImageTextWorkflow,
        IMAGE_EDIT: minimaxH3ImageEditWorkflow,
    },
    training: {
        aiToolkit: {
            arch: "minimax_h3_image",
            nameOrPath: "Comfy-Org/MiniMax-H3-Image",
            // Модель дистиллирована: 6 шагов, cfg 1 (шаблон)
            sample: {
                sampler: "flowmatch",
                steps: 6,
                guidance: 1,
                width: 1024,
                height: 1024,
            },
        },
    },
});
