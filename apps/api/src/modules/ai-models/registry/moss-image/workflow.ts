import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";
import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import textApi from "@/modules/ai-models/registry/moss-image/text-to-image-api.json";
import prompts from "@/modules/ai-models/registry/moss-image/upsampler-prompts.json";

/** Быстрый режим: 8-шаговая DMD-LoRA lodestones для SFT (автор советует силу 0,7) */
export const MOSS_FAST_LORA =
    "moss_image_sft_8step_dmd_lora_latest.safetensors";

/** LoRA стиля сообщества (AI-Toolkit, под MOSS): «любительское фото» и «реализм, случайный кадр» */
export const MOSS_AMATEUR_LORA = "amateursnapshot_moss.safetensors";
export const MOSS_CANDID_LORA = "moss_realistic_candid_lora.safetensors";

/**
 * Расширитель промпта — по шаблону ComfyUI «MOSS-Image: Text to Image»: генерирует сам
 * энкодер модели (нода 2, Qwen3.5-9B) — лишней памяти и файлов не нужно. Системный промпт —
 * из шаблона (по официальному MOSS-Image Prompt Enhancer). TextGenerate — как в шаблоне:
 * 4096 токенов, temperature 0,7, top_k 64, top_p 0,95, min_p 0,05, без «thinking»
 */
const upsamplerNodes: ComfyWorkflow = {
    up_system: {
        class_type: "PrimitiveStringMultiline",
        inputs: { value: prompts.textToImage },
    },
    up_gen: {
        class_type: "TextGenerate",
        inputs: {
            clip: ["2", 0],
            prompt: "",
            max_length: 4096,
            sampling_mode: "on",
            "sampling_mode.temperature": 0.7,
            "sampling_mode.top_k": 64,
            "sampling_mode.top_p": 0.95,
            "sampling_mode.min_p": 0.05,
            "sampling_mode.repetition_penalty": 1,
            "sampling_mode.presence_penalty": 0,
            "sampling_mode.seed": 0,
            thinking: false,
            use_default_template: true,
            mtp: "auto",
            system_prompt: ["up_system", 0],
        },
    },
};

/**
 * MOSS Image SFT: фото по тексту. По шаблону ComfyUI «MOSS-Image: Text to Image» (подграф
 * развёрнут в обычные ноды; Skip Layer Guidance в шаблоне выключен — не берём).
 * 1 — модель (INT8), 2 — энкодер Qwen3.5-9B INT8 (тип moss_image), 3 — VAE FLUX.2 small,
 * 4 — промпт, 5 — негатив (рекомендованный авторами), 6 — EmptyFlux2LatentImage (размер,
 * кратно 16), 7 — KSampler (25 шагов, cfg 2,5, er_sde/simple — быстрые значения шаблона;
 * у авторов 50 и 3), 8 — декодер, 9 — сохранение. LoRA вставляются после ноды 1.
 */
export const mossImageTextWorkflow: ModelWorkflow = {
    api: textApi,
    supportsNegative: true,
    inputs: {
        prompt: { node: "4", input: "text" },
        negativePrompt: { node: "5", input: "text" },
        width: { node: "6", input: "width" },
        height: { node: "6", input: "height" },
        batchSize: { node: "6", input: "batch_size" },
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
        nodes: upsamplerNodes,
        generator: "up_gen",
    },
    loraAfter: "1",
    toggleLoras: [
        {
            setting: "fastLora",
            name: MOSS_FAST_LORA,
            strength: 0.7,
            // DMD-дистилляция: 8 шагов без CFG
            settings: { steps: 8, cfg: 1 },
        },
        // Стиль: сила из настройки (0 — выключена), можно несколько сразу
        { setting: "loraAmateurSnapshot", name: MOSS_AMATEUR_LORA },
        { setting: "loraRealisticCandid", name: MOSS_CANDID_LORA },
    ],
};
