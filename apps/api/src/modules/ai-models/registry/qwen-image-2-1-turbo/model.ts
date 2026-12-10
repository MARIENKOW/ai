import {
    samplerSetting,
    loaderSlots,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";
import {
    QWEN_PE_I2I_FILE,
    QWEN_PE_T2I_FILE,
} from "@/modules/ai-models/registry/qwen-image-2-1/upsampler";
import {
    qwenImage21TurboEditWorkflow,
    qwenImage21TurboTextWorkflow,
} from "@/modules/ai-models/registry/qwen-image-2-1-turbo/workflow";

export const qwenImage21Turbo = defineModel({
    id: "qwen-image-2-1-turbo",
    // LoRA подходят всем моделям семейства (обычная и ускоренная — одна нейросеть)
    loraFamily: "qwen-image-2-1",
    name: "Qwen-Image 2.1 Turbo",
    description:
        "Быстрая (дистиллированная) Qwen-Image 2.1: генерация и правка за 8 шагов. Энкодер, VAE и расширители — общие с полной версией.",
    strengths: [
        "В ≈3 раза быстрее полной Qwen-Image 2.1",
        "Лучший текст на картинке",
        "Генерация и «Дополнить» в одной модели",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT"],
    license: "Qwen Research License (некоммерческая)",
    // Файлы и значения — из шаблонов ComfyUI «Qwen Image 2.1 Turbo» (Comfy-Org/Qwen-Image-2.1)
    // Загрузчики шаблона: файлы версий весов (они — в базе, правятся на сайте)
    slots: loaderSlots({ model: "1", clip: "2", vae: "3" }, "qwen_image"),
    // Версии весов — в базе (ai_model_versions): файлы по слотам и свои значения настроек
    weights: [],
    settings: [
        // Шаги (8) и cfg (1) задаёт расписание дистилляции — менять можно только сэмплер
        samplerSetting("euler"),
        {
            key: "upsampler",
            kind: "boolean",
            default: false,
            requiresFiles: [QWEN_PE_T2I_FILE, QWEN_PE_I2I_FILE],
        },
    ],
    workflows: {
        TEXT_TO_IMAGE: qwenImage21TurboTextWorkflow,
        IMAGE_EDIT: qwenImage21TurboEditWorkflow,
    },
});
