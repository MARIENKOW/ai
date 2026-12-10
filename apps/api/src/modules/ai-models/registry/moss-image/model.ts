import {
    cfgSetting,
    file,
    loraStrengthSetting,
    samplerSetting,
    schedulerSetting,
    stepsSetting,
    trainingSettings,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import {
    MOSS_AMATEUR_LORA,
    MOSS_CANDID_LORA,
    MOSS_FAST_LORA,
    mossImageTextWorkflow,
} from "@/modules/ai-models/registry/moss-image/workflow";

export const mossImage = defineModel({
    id: "moss-image",
    name: "MOSS Image",
    description:
        "Фотореализм без «AI-лоска» (5B, OpenMOSS, окт. 2026): длинные промпты, текст на картинке, раскладка. Только фото по тексту: правка по фото у MOSS не справляется — для «Дополнить» Klein / Fibo.",
    strengths: [
        "Естественные фото без «пластика»",
        "Текст и надписи на картинке, длинные промпты",
        "Быстрый режим (8 шагов) и LoRA стиля",
        "Apache 2.0 — можно в коммерцию",
    ],
    capabilities: ["TEXT_TO_IMAGE", "LORA_TRAINING"],
    license:
        "Apache 2.0 (модель, энкодер, VAE, LoRA быстрого режима); LoRA стиля и сборка Jib Mix — лицензии на их страницах",
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "moss_image"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Быстрые значения шаблона ComfyUI (у авторов 50 шагов и cfg 3)
        stepsSetting(25, { min: 4, max: 100 }),
        cfgSetting(2.5, { min: 1, max: 10 }),
        samplerSetting("er_sde"),
        schedulerSetting("simple"),
        // Расширитель — её же энкодер: шаблон держит включённым
        { key: "upsampler", kind: "boolean", default: true },
        {
            key: "fastLora",
            kind: "boolean",
            default: false,
            requiresFiles: [file("loras", MOSS_FAST_LORA)],
        },
        // LoRA стиля (сила, 0 — выключена; только фото по тексту)
        loraStrengthSetting("loraAmateurSnapshot", MOSS_AMATEUR_LORA),
        loraStrengthSetting("loraRealisticCandid", MOSS_CANDID_LORA),
        // Обучение LoRA персоны (AI-Toolkit) — на Base (без дистилляции CFG)
        ...trainingSettings(),
    ],
    workflows: {
        TEXT_TO_IMAGE: mossImageTextWorkflow,
    },
    training: {
        aiToolkit: {
            arch: "moss_image",
            // Base лучше для LoRA (без пост-обучения и дистилляции CFG); LoRA работает и на SFT.
            // AI-Toolkit берёт bf16 Base из Comfy-Org/MOSS-Image и энкодер INT8 — сам
            nameOrPath: "OpenMOSS-Team/MOSS-Image-Base",
            // Тестовые фото — как генерирует Base у авторов (50 шагов, cfg 3), короче для скорости
            sample: {
                sampler: "flowmatch",
                steps: 30,
                guidance: 3,
                width: 768,
                height: 1024,
            },
        },
    },
});
