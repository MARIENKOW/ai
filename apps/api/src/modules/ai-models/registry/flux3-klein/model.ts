import {
    flux3KleinTextWorkflow,
    flux3KleinWorkflow,
} from "@/modules/ai-models/registry/flux3-klein/workflow";
import {
    cfgSetting,
    referenceMegapixelsSetting,
    samplerSetting,
    schedulerSetting,
    stepsSetting,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import { KLEIN_UPSAMPLER_FILE } from "@/modules/ai-models/registry/flux3-klein/upsampler";

export const flux3Klein = defineModel({
    id: "flux3-klein",
    name: "FLUX 3 Image Klein",
    description:
        "Генерация и правка по фото в одной модели (5.6B, окт. 2026): до 10 референсов. Фото по тексту и «Дополнить» — новые позы и сцены той же персоны.",
    strengths: [
        "Новые позы и сцены по фото персоны",
        "До 10 референсов",
        "№3–4 среди открытых моделей (генерация и правка)",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT"],
    license:
        "FLUX Kommunity License (некоммерческая; коммерция — до $5M выручки)",
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "flux3"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Distilled: 16 шагов, cfg 1
        stepsSetting(16, { min: 1, max: 50 }),
        cfgSetting(1, { min: 1, max: 5 }),
        samplerSetting("euler"),
        schedulerSetting("simple"),
        // ReferenceMultiLatent разрешает 0,01–16 Мп; для набора LoRA — около 1
        referenceMegapixelsSetting(1, { min: 0.25, max: 4 }),
        {
            // Расширитель промпта Qwen3.5-9B: авторы советуют, но на Mac 24 ГБ — подкачка
            key: "upsampler",
            kind: "boolean",
            default: false,
            requiresFiles: [KLEIN_UPSAMPLER_FILE],
        },
    ],
    workflows: {
        TEXT_TO_IMAGE: flux3KleinTextWorkflow,
        IMAGE_EDIT: flux3KleinWorkflow,
    },
});
