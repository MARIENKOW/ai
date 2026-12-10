import {
    cfgSetting,
    samplerSetting,
    schedulerSetting,
    shiftSetting,
    stepsSetting,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import { zImageTurboWorkflow } from "@/modules/ai-models/registry/z-image-turbo/workflow";

export const zImageTurbo = defineModel({
    id: "z-image-turbo",
    // LoRA подходят всем моделям семейства (обычная и ускоренная — одна нейросеть)
    loraFamily: "z-image",
    name: "Z-Image Turbo",
    description:
        "Быстрая модель для генерации фото по тексту. Первая модель для разработки.",
    strengths: [
        "Отличный реализм кожи",
        "Мало шагов — быстрая генерация",
        "Подходит для частой генерации",
    ],
    capabilities: ["TEXT_TO_IMAGE"],
    license: "Apache 2.0",
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "72", clip: "73", vae: "63" }, "lumina2"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Turbo: 8 шагов, cfg 1 (дистиллированная) — выше обычно портит картинку
        stepsSetting(8, { min: 1, max: 30 }),
        cfgSetting(1, { min: 1, max: 5 }),
        samplerSetting("res_multistep"),
        schedulerSetting("simple"),
        shiftSetting(3, { min: 1, max: 10 }),
    ],
    workflows: { TEXT_TO_IMAGE: zImageTurboWorkflow },
});
