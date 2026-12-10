import { fibo2EditTurboWorkflow } from "@/modules/ai-models/registry/fibo2-edit-turbo/workflow";
import {
    cfgSetting,
    samplerSetting,
    schedulerSetting,
    stepsSetting,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";

export const fibo2EditTurbo = defineModel({
    id: "fibo2-edit-turbo",
    name: "Fibo 2.0 Edit Turbo",
    description:
        "Быстрая правка по фото (Bria, 8B, окт. 2026): 4 шага. №2 среди открытых моделей правки. Для «Дополнить» — смена одежды, фона, деталей.",
    strengths: [
        "№2 среди открытых в правке",
        "4 шага — быстрее FLUX 3 Klein",
        "Энкодер и VAE общие с FLUX 3 Klein",
    ],
    capabilities: ["IMAGE_EDIT"],
    license: "CC BY-NC 4.0 (только некоммерческая)",
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "fibo2"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Turbo: 4 шага, cfg 1
        stepsSetting(4, { min: 1, max: 20 }),
        cfgSetting(1, { min: 1, max: 5 }),
        samplerSetting("euler"),
        schedulerSetting("simple"),
    ],
    workflows: { IMAGE_EDIT: fibo2EditTurboWorkflow },
});
