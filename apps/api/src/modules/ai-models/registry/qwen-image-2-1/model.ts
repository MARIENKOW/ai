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
    QWEN_PE_I2I_FILE,
    QWEN_PE_T2I_FILE,
} from "@/modules/ai-models/registry/qwen-image-2-1/upsampler";
import {
    qwenImage21EditWorkflow,
    qwenImage21TextWorkflow,
} from "@/modules/ai-models/registry/qwen-image-2-1/workflow";

export const qwenImage21 = defineModel({
    id: "qwen-image-2-1",
    // LoRA подходят всем моделям семейства (обычная и ускоренная — одна нейросеть)
    loraFamily: "qwen-image-2-1",
    name: "Qwen-Image 2.1",
    description:
        "Генерация и правка в одной модели (7B, сент. 2026): до 10 референсов, лучший текст на картинке. №2 в генерации и №3 в правке среди открытых. Полная версия — 25 шагов; быстрая — Qwen-Image 2.1 Turbo.",
    strengths: [
        "Лучший текст на картинке",
        "Правка по нескольким фото-образцам",
        "Генерация и «Дополнить» в одной модели",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT", "LORA_TRAINING"],
    license: "Qwen Research License (некоммерческая)",
    // Файлы и значения — из шаблонов ComfyUI «Qwen Image 2.1» (Comfy-Org/Qwen-Image-2.1)
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "qwen_image"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Шаблон: 25 шагов, cfg 1
        stepsSetting(25, { min: 4, max: 100 }),
        cfgSetting(1, { min: 1, max: 10 }),
        samplerSetting("euler"),
        schedulerSetting("simple"),
        {
            // Расширители промпта (Qwen3.5-9B, по одному на генерацию и правку): шаблон — выкл
            key: "upsampler",
            kind: "boolean",
            default: false,
            requiresFiles: [QWEN_PE_T2I_FILE, QWEN_PE_I2I_FILE],
        },
        // Обучение LoRA персоны (AI-Toolkit) — на полной модели
        ...trainingSettings(),
    ],
    workflows: {
        TEXT_TO_IMAGE: qwenImage21TextWorkflow,
        IMAGE_EDIT: qwenImage21EditWorkflow,
    },
    training: {
        aiToolkit: {
            arch: "qwen_image_2",
            // Полная модель из репака Comfy-Org (Turbo — только через обучающий адаптер);
            // LoRA с полной работает и на Turbo — та же архитектура
            nameOrPath: "Comfy-Org/Qwen-Image-2.1",
            sample: {
                sampler: "flowmatch",
                steps: 25,
                guidance: 1,
                width: 768,
                height: 1024,
            },
        },
    },
});
