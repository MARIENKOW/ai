import {
    cfgSetting,
    samplerSetting,
    schedulerSetting,
    stepsSetting,
    trainingSettings,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import { krea2TurboTextWorkflow } from "@/modules/ai-models/registry/krea2-turbo/workflow";

export const krea2Turbo = defineModel({
    // id остался от «Krea 2 Turbo» (хранится в БД и задачах); Raw — теперь версия весов этой модели
    id: "krea2-turbo",
    // LoRA подходят всем моделям семейства (обычная и ускоренная — одна нейросеть)
    loraFamily: "krea2",
    name: "Krea 2",
    description:
        "Генерация по тексту с лучшей эстетикой картинки (Krea AI, 12.9B, июнь 2026). Версии весов: Turbo — 8 шагов, быстро; Raw — полная, 28 шагов, с негативом (на ней учат LoRA); доработки сообщества. Правки по фото нет — для «Дополнить» Klein / Fibo / Qwen.",
    strengths: [
        "Самая «красивая» картинка: свет, цвет, композиция",
        "Turbo: 8 шагов — быстро для 13B; Raw — максимальная точность и негатив",
        "Встроенный расширитель промпта без лишней памяти",
    ],
    capabilities: ["TEXT_TO_IMAGE", "LORA_TRAINING"],
    license:
        "Krea 2 Community License: бесплатно при выручке до $1M, с ограничениями использования",
    // Шаблон — из ComfyUI «Krea-2» (Comfy-Org/Krea-2)
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "krea2"),
    // Версии весов (Turbo INT8 / BF16 / FP8, Raw BF16, доработки сообщества) — в базе
    // (ai_model_versions): файлы по слотам и свои значения настроек, правятся на сайте
    weights: [],
    settings: [
        // Общие настройки; свои значения и границы — у версий в базе (Turbo: 8 шагов, cfg 1;
        // Raw: 28 шагов, cfg 4,5, без расширителя)
        stepsSetting(8, { min: 1, max: 80 }),
        cfgSetting(1, { min: 1, max: 10 }),
        samplerSetting("euler"),
        schedulerSetting("simple"),
        // Расширитель — её же энкодер: шаблон держит включённым
        { key: "upsampler", kind: "boolean", default: true },
        // Обучение LoRA персоны (AI-Toolkit) — на Krea 2 Raw. Значения — как в рабочем конфиге
        // ivdaria (обучилась на этой машине): 1024 px (Krea 2 учили на 256/512/1024, на 768 —
        // жалобы), rank/alpha 32, lr 1e-4, 2000 шагов, чекпоинт каждые 250, тестовые фото с 500
        ...trainingSettings({
            trainResolution: "1024",
            trainRank: 32,
            trainAlpha: 32,
            trainLearningRate: 0.0001,
            trainSteps: 2000,
            trainSaveEvery: 250,
            trainSampleStart: 500,
            trainCacheText: true,
        }),
    ],
    workflows: { TEXT_TO_IMAGE: krea2TurboTextWorkflow },
    training: {
        aiToolkit: {
            arch: "krea2",
            // Учим на Raw (без дистилляции) — LoRA с Raw работает на Turbo без изменений
            nameOrPath: "krea/Krea-2-Raw",
            // Как в рабочем конфиге: шаги по времени — sigmoid
            train: { timestep_type: "sigmoid" },
            // Тестовые фото — на Raw (многошаговая, нужен guidance > 1): как в рабочем конфиге
            sample: {
                sampler: "flowmatch",
                steps: 28,
                guidance: 4,
                width: 832,
                height: 1216,
            },
            // Как в рабочем конфиге на машине с AI-Toolkit: models/krea2, qwen3vl_4b, qwen_image
            local: {
                nameOrPath: "krea2/krea2_raw_bf16.safetensors",
                modelKwargs: {
                    text_encoder_path: "qwen3vl_4b",
                    vae_path: "qwen_image",
                },
            },
        },
    },
});
