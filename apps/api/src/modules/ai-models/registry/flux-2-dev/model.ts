import {
    file,
    guidanceSetting,
    samplerSetting,
    stepsSetting,
} from "@/modules/ai-models/registry/presets";
import { defineModel } from "@/modules/ai-models/registry/types";

export const flux2Dev = defineModel({
    id: "flux-2-dev",
    name: "FLUX.2 [dev]",
    description:
        "Крупная модель с максимальной детализацией: генерация и редактирование по нескольким референсам.",
    strengths: [
        "Максимальная детализация и фотореализм",
        "Редактирование по нескольким референсам",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT"],
    // Воркфлоу — когда подключим; файлы и значения — из шаблона ComfyUI «FLUX.2 Dev (FP8)»
    weights: [
        {
            id: "fp8",
            label: "FP8 (официальная)",
            files: [
                file("diffusion_models", "flux2_dev_fp8mixed.safetensors"),
                file("text_encoders", "mistral_3_small_flux2_fp8.safetensors"),
                file("vae", "flux2-vae.safetensors"),
            ],
            nodes: {},
        },
        {
            id: "gguf-q4",
            label: "GGUF Q4 (сжатая)",
            files: [],
            nodes: {},
        },
    ],
    settings: [
        // Шаблон: Flux2Scheduler 20 шагов, FluxGuidance 4, KSamplerSelect euler (CFG не используется)
        stepsSetting(20, { min: 4, max: 100 }),
        guidanceSetting(4, { min: 1, max: 10 }),
        samplerSetting("euler"),
    ],
});
