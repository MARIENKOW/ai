import {
    cfgSetting,
    samplerSetting,
    schedulerSetting,
    shiftSetting,
    stepsSetting,
    trainingSettings,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import { zImageWorkflow } from "@/modules/ai-models/registry/z-image/workflow";

export const zImage = defineModel({
    id: "z-image",
    // LoRA подходят всем моделям семейства (обычная и ускоренная — одна нейросеть)
    loraFamily: "z-image",
    name: "Z-Image (base)",
    description:
        "Недистиллированная версия Z-Image — основа для обучения LoRA персон. Генерирует тоже, но медленнее Turbo.",
    strengths: [
        "Подходит для обучения LoRA",
        "Полный контроль: CFG и негативный промпт",
        "Реализм кожи как у Turbo",
    ],
    capabilities: ["LORA_TRAINING", "TEXT_TO_IMAGE"],
    license: "Apache 2.0",
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "9", clip: "7", vae: "4" }, "lumina2"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Полная модель: 25–50 шагов, cfg 3–5
        stepsSetting(25, { min: 4, max: 100 }),
        cfgSetting(4, { min: 1, max: 10 }),
        samplerSetting("res_multistep"),
        schedulerSetting("simple"),
        shiftSetting(3, { min: 1, max: 10 }),
        // Обучение LoRA персоны (AI-Toolkit): 20 фото × 100 шагов, rank 16, 768 — под Mac 24 ГБ
        ...trainingSettings(),
    ],
    workflows: { TEXT_TO_IMAGE: zImageWorkflow },
    training: {
        aiToolkit: {
            arch: "zimage",
            // Полные веса с Hugging Face (GGUF из ComfyUI учить нельзя); AI-Toolkit сожмёт их сам
            nameOrPath: "Tongyi-MAI/Z-Image",
            train: { timestep_type: "weighted" },
            // Тестовые фото — как генерирует сама Z-Image (base): 25 шагов, cfg 4
            sample: {
                sampler: "flowmatch",
                steps: 25,
                guidance: 4,
                width: 768,
                height: 1024,
            },
        },
    },
});
