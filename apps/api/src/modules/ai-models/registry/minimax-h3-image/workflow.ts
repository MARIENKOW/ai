import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";
import { file } from "@/modules/ai-models/registry/presets";
import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import textApi from "@/modules/ai-models/registry/minimax-h3-image/text-to-image-api.json";
import api from "@/modules/ai-models/registry/minimax-h3-image/workflow-api.json";
import prompts from "@/modules/ai-models/registry/minimax-h3-image/upsampler-prompts.json";

/** Расширитель промпта MiniMax: Qwen3.5-9B w4a8 (Comfy-Org/Qwen3.5) */
export const MINIMAX_UPSAMPLER_FILE = file(
    "text_encoders",
    "qwen3.5_9b_w4a8_gptq.safetensors",
);

/**
 * Расширитель промпта — по шаблонам ComfyUI «MiniMax H3 Image»: текст пользователя
 * вставляется в большой шаблон-инструкцию (up_fill, на место «{input text}»), Qwen3.5-9B
 * с «thinking» отвечает JSON, из него берётся expanded_caption (up_json) — он и идёт
 * в промпт. В правке расширитель видит и фото-образцы (images.image1…).
 */
const upsamplerNodes = (template: string): ComfyWorkflow => ({
    up_clip: {
        class_type: "CLIPLoader",
        inputs: {
            clip_name: MINIMAX_UPSAMPLER_FILE.name,
            type: "minimax",
            device: "default",
        },
    },
    up_system: {
        class_type: "PrimitiveStringMultiline",
        inputs: { value: prompts.system },
    },
    up_template: {
        class_type: "PrimitiveStringMultiline",
        inputs: { value: template },
    },
    up_fill: {
        class_type: "StringReplace",
        inputs: {
            string: ["up_template", 0],
            find: "{input text}",
            replace: "",
        },
    },
    up_gen: {
        class_type: "TextGenerateV2",
        inputs: {
            clip: ["up_clip", 0],
            prompt: ["up_fill", 0],
            max_length: 8192,
            sampling_mode: "on",
            "sampling_mode.temperature": 1,
            "sampling_mode.top_k": 20,
            "sampling_mode.top_p": 0.95,
            "sampling_mode.min_p": 0,
            "sampling_mode.repetition_penalty": 1,
            "sampling_mode.seed": 0,
            "sampling_mode.presence_penalty": 0,
            thinking: true,
            use_default_template: true,
            mtp: "auto",
            system_prompt: ["up_system", 0],
        },
    },
    up_json: {
        class_type: "JsonExtractString",
        inputs: { json_string: ["up_gen", 0], key: "expanded_caption" },
    },
});

/**
 * MiniMax H3-Image: фото по тексту — по шаблону ComfyUI «MiniMax H3 Image: Text to Image»
 * (подграф развёрнут). Файлы — официальная урезанная INT8. 1 — модель, 2 — энкодер
 * Qwen3-VL-32B (тип minimax), 3 — VAE, 4 — MiniMaxH3ImageConditioning (промпт, размер;
 * модель настроена на ≈2048² = 4 Мп, у нас размер — из окна генерации), 5 — пустой негатив
 * (ConditioningZeroOut), 7 — KSampler (6 шагов, cfg 1), 8 — декодер, 9 — сохранение.
 */
export const minimaxH3ImageTextWorkflow: ModelWorkflow = {
    api: textApi,
    // Негатив обнулён — модель дистиллирована (cfg 1)
    supportsNegative: false,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        width: { node: "4", input: "width" },
        height: { node: "4", input: "height" },
        seed: { node: "7", input: "seed" },
    },
    settings: {
        steps: { node: "7", input: "steps" },
        cfg: { node: "7", input: "cfg" },
        sampler: { node: "7", input: "sampler_name" },
        scheduler: { node: "7", input: "scheduler" },
    },
    upsampler: {
        setting: "upsampler",
        nodes: upsamplerNodes(prompts.textToImage),
        generator: "up_gen",
        entry: { node: "up_fill", input: "replace" },
        output: "up_json",
    },
    loraAfter: "1",
};

/**
 * MiniMax H3-Image: правка по фото («Дополнить») — по шаблону «MiniMax H3 Image: Image Edit».
 * 10 — Load Image (референс 1, «<Picture 1>» в промпте; image_1 — фото, которое правим),
 * 4 — MiniMaxH3ImageConditioning с VAE: размер 0 = как у первого фото после его
 * масштабирования (нода сама ужимает образцы — шаблонные Resize не нужны). Остальное —
 * как в фото по тексту.
 */
export const minimaxH3ImageEditWorkflow: ModelWorkflow = {
    api,
    supportsNegative: false,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        seed: { node: "7", input: "seed" },
    },
    settings: {
        steps: { node: "7", input: "steps" },
        cfg: { node: "7", input: "cfg" },
        sampler: { node: "7", input: "sampler_name" },
        scheduler: { node: "7", input: "scheduler" },
    },
    references: {
        loadNode: "10",
        target: { node: "4", input: (i) => `images.image_${i + 1}` },
        token: (i) => `<Picture ${i + 1}>`,
        max: 4,
    },
    upsampler: {
        setting: "upsampler",
        nodes: upsamplerNodes(prompts.imageEdit),
        generator: "up_gen",
        entry: { node: "up_fill", input: "replace" },
        output: "up_json",
        images: { node: "up_gen", input: (i) => `images.image${i + 1}` },
    },
    loraAfter: "1",
};
