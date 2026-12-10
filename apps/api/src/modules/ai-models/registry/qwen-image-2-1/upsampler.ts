import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";
import prompts from "@/modules/ai-models/registry/qwen-image-2-1/upsampler-prompts.json";
import { file } from "@/modules/ai-models/registry/presets";
import { ModelWorkflow } from "@/modules/ai-models/registry/types";

/**
 * Расширитель промпта Qwen-Image 2.1 — по шаблонам ComfyUI «Qwen Image 2.1» (и Turbo):
 * отдельные Qwen3.5-9B под генерацию (pe_t2i) и под правку (pe_i2i, видит фото-образцы).
 * Системные промпты — оттуда же. TextGenerate — как в шаблоне: 4096 токенов, temperature 1,
 * top_k 20, top_p 0,95, без «thinking». Общий у полной модели и Turbo.
 */
export const QWEN_PE_T2I_FILE = file(
    "text_encoders",
    "qwen3.5_9b_qwen_image_2.1_pe_t2i.int8_convrot.safetensors",
);
export const QWEN_PE_I2I_FILE = file(
    "text_encoders",
    "qwen3.5_9b_qwen_image_2.1_pe_i2i.int8_convrot.safetensors",
);

const nodes = (
    clipName: string,
    clipType: string,
    systemPrompt: string,
    presencePenalty: number,
    withImages: boolean,
): ComfyWorkflow => ({
    up_clip: {
        class_type: "CLIPLoader",
        inputs: { clip_name: clipName, type: clipType, device: "default" },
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
            max_length: 4096,
            sampling_mode: "on",
            "sampling_mode.temperature": 1,
            "sampling_mode.top_k": 20,
            "sampling_mode.top_p": 0.95,
            "sampling_mode.min_p": 0,
            "sampling_mode.repetition_penalty": 1,
            "sampling_mode.seed": 0,
            "sampling_mode.presence_penalty": presencePenalty,
            thinking: false,
            use_default_template: true,
            mtp: "auto",
            system_prompt: ["up_system", 0],
            ...(withImages && { image: ["up_images", 0] }),
        },
    },
    ...(withImages && {
        // Фото-образцы одной пачкой (images.image0… подключает buildWorkflow)
        up_images: { class_type: "BatchImagesNode", inputs: {} },
    }),
});

export const qwenTextUpsampler: ModelWorkflow["upsampler"] = {
    setting: "upsampler",
    // Тип энкодера — как в шаблоне генерации
    nodes: nodes(
        QWEN_PE_T2I_FILE.name,
        "stable_diffusion",
        prompts.textToImage,
        1.5,
        false,
    ),
    generator: "up_gen",
};

export const qwenEditUpsampler: ModelWorkflow["upsampler"] = {
    setting: "upsampler",
    nodes: nodes(
        QWEN_PE_I2I_FILE.name,
        "qwen_image",
        prompts.imageEdit,
        0,
        true,
    ),
    generator: "up_gen",
    images: { node: "up_images", input: (i) => `images.image${i}` },
};
