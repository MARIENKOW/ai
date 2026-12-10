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
    fibo2DevEditWorkflow,
    fibo2DevTextWorkflow,
} from "@/modules/ai-models/registry/fibo2-dev/workflow";

export const fibo2Dev = defineModel({
    id: "fibo2-dev",
    name: "Fibo 2.0 Dev",
    description:
        "Полная версия Fibo 2.0 (Bria, 8B): генерация и правка, 50 шагов, cfg 5; основа для дообучения. №4 в генерации среди открытых.",
    strengths: [
        "Генерация и правка в одной модели",
        "Промпт — текст или структурированный JSON (VGL)",
        "Основа для LoRA",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT", "LORA_TRAINING"],
    license: "CC BY-NC 4.0 (только некоммерческая)",
    // Файлы и значения — из шаблона ComfyUI «Fibo 2.0 Dev: Image Edit» (Comfy-Org/Fibo-2.0)
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "fibo2"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Полная модель: 50 шагов, cfg 5 (шаблон)
        stepsSetting(50, { min: 4, max: 100 }),
        cfgSetting(5, { min: 1, max: 15 }),
        samplerSetting("euler"),
        schedulerSetting("simple"),
        // Обучение LoRA персоны (AI-Toolkit) — Fibo 2.0 Dev задумана как основа для дообучения
        ...trainingSettings(),
    ],
    workflows: {
        TEXT_TO_IMAGE: fibo2DevTextWorkflow,
        IMAGE_EDIT: fibo2DevEditWorkflow,
    },
    training: {
        aiToolkit: {
            arch: "fibo2",
            // Репак Comfy-Org: при qfloat8 AI-Toolkit берёт BF16 и сжимает сам
            nameOrPath: "Comfy-Org/Fibo-2.0",
            // Тестовые фото — как генерирует Dev (cfg 5), шагов меньше 50 ради скорости
            sample: {
                sampler: "flowmatch",
                steps: 30,
                guidance: 5,
                width: 768,
                height: 1024,
            },
        },
    },
});
