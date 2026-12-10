import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";
import prompts from "@/modules/ai-models/registry/flux3-klein/upsampler-prompts.json";
import { file } from "@/modules/ai-models/registry/presets";
import { ModelWorkflow } from "@/modules/ai-models/registry/types";

/**
 * Расширитель промпта FLUX 3 Klein (Qwen3.5-9B от BFL) — по шаблонам ComfyUI
 * «FLUX 3 Image Klein Distilled: Text to Image / Image Edit». Системные промпты — оттуда же
 * (upsampler-prompts.json). TextGenerate — как в шаблоне: 3584 токена, sampling «on»,
 * temperature 1, top_k 1, top_p 0,95, repetition 1,05, без «thinking».
 * На Mac 24 ГБ работает, но уходит в подкачку (≈10 ГБ сверх Klein) — по умолчанию выключен.
 */
export const KLEIN_UPSAMPLER_FILE = file(
    "text_encoders",
    "qwen3.5_9b_flux3_prompt_upsampler_int8_convrot.safetensors",
);

const nodes = (
    systemPrompt: string,
    presencePenalty: number,
    withImages: boolean,
): ComfyWorkflow => ({
    up_clip: {
        class_type: "CLIPLoader",
        inputs: {
            clip_name: KLEIN_UPSAMPLER_FILE.name,
            type: "flux3",
            device: "default",
        },
    },
    up_system: {
        class_type: "PrimitiveStringMultiline",
        inputs: { value: systemPrompt },
    },
    up_gen: {
        class_type: "TextGenerate",
        inputs: {
            clip: ["up_clip", 0],
            prompt: "",
            max_length: 3584,
            sampling_mode: "on",
            "sampling_mode.temperature": 1,
            "sampling_mode.top_k": 1,
            "sampling_mode.top_p": 0.95,
            "sampling_mode.min_p": 0,
            "sampling_mode.repetition_penalty": 1.05,
            "sampling_mode.seed": 0,
            "sampling_mode.presence_penalty": presencePenalty,
            thinking: false,
            use_default_template: true,
            mtp: "off",
            system_prompt: ["up_system", 0],
            ...(withImages && { image: ["up_images", 0] }),
        },
    },
    ...(withImages && {
        // Фото-референсы одной пачкой (images.image0… подключает buildWorkflow)
        up_images: { class_type: "BatchImagesNode", inputs: {} },
    }),
});

export const kleinTextUpsampler: ModelWorkflow["upsampler"] = {
    setting: "upsampler",
    nodes: nodes(prompts.textToImage, 1.5, false),
    generator: "up_gen",
};

export const kleinEditUpsampler: ModelWorkflow["upsampler"] = {
    setting: "upsampler",
    nodes: nodes(prompts.imageEdit, 0, true),
    generator: "up_gen",
    images: { node: "up_images", input: (i) => `images.image${i}` },
};
