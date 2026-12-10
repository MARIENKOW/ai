import {
    AI_TRAINING_FOCUS,
    AI_TRAINING_OPTIMIZERS,
    AI_TRAINING_RESOLUTIONS,
    AiTrainingSettingKey,
    COMFY_SAMPLERS,
    COMFY_SCHEDULERS,
} from "@myorg/shared/dto";
import {
    LoaderSlot,
    LoaderSlotName,
    ModelSettingDef,
    WeightsFolder,
    WeightsNode,
} from "@/modules/ai-models/registry/types";

/**
 * Заготовки для реестра: общие настройки (границы — как у нод ComfyUI или разумные)
 * и ноды-загрузчики для версий весов. Значение по умолчанию у каждой модели своё.
 */

// ── Настройки ────────────────────────────────────────────────────────────────
// Границы — у каждой модели свои (широкие: менять можно всё, но без заведомой поломки)

interface Range {
    min: number;
    max: number;
}

/** Шаги KSampler */
export const stepsSetting = (
    value: number,
    { min, max }: Range,
): ModelSettingDef => ({ key: "steps", kind: "int", default: value, min, max });

/** CFG: 1 — негатив не считается (дистиллированные модели), выше — строже к промпту и вдвое дольше */
export const cfgSetting = (
    value: number,
    { min, max }: Range,
): ModelSettingDef => ({
    key: "cfg",
    kind: "float",
    default: value,
    min,
    max,
    step: 0.1,
});

/** Guidance (FluxGuidance) — у FLUX вместо CFG, без замедления */
export const guidanceSetting = (
    value: number,
    { min, max }: Range,
): ModelSettingDef => ({
    key: "guidance",
    kind: "float",
    default: value,
    min,
    max,
    step: 0.1,
});

export const samplerSetting = (value: string): ModelSettingDef => ({
    key: "sampler",
    kind: "select",
    default: value,
    options: COMFY_SAMPLERS,
});

export const schedulerSetting = (value: string): ModelSettingDef => ({
    key: "scheduler",
    kind: "select",
    default: value,
    options: COMFY_SCHEDULERS,
});

/** Shift (ModelSamplingAuraFlow) */
export const shiftSetting = (
    value: number,
    { min, max }: Range,
): ModelSettingDef => ({
    key: "shift",
    kind: "float",
    default: value,
    min,
    max,
    step: 0.1,
});

/** Во сколько мегапикселей ужимать фото-референс (ReferenceMultiLatent) */
export const referenceMegapixelsSetting = (
    value: number,
    { min, max }: Range,
): ModelSettingDef => ({
    key: "referenceMegapixels",
    kind: "float",
    default: value,
    min,
    max,
    step: 0.05,
});

/**
 * Сила LoRA стиля (toggleLoras): 0 — выключена, файл нужен только включённой.
 * Ключ — из AI_LORA_SETTING_KEYS
 */
export const loraStrengthSetting = (
    key: ModelSettingDef["key"],
    loraFile: string,
): ModelSettingDef => ({
    key,
    kind: "float",
    default: 0,
    min: 0,
    max: 2,
    step: 0.05,
    requiresFiles: [{ folder: "loras", name: loraFile }],
});

// ── Обучение LoRA (AI-Toolkit) ────────────────────────────────────────────────

/** Значения по умолчанию для обучения персоны; у модели можно переопределить любые */
export type TrainingDefaults = Partial<
    Record<AiTrainingSettingKey, number | string | boolean>
>;

/**
 * Все настройки обучения LoRA — одинаковые у всех моделей с рецептом AI-Toolkit,
 * отличаются только значения по умолчанию. Сжатие и экономия памяти — под железо:
 * по умолчанию закрыты от админов (как версия весов).
 */
export const trainingSettings = (
    overrides: TrainingDefaults = {},
): ModelSettingDef[] => {
    const v = <T extends number | string | boolean>(
        key: AiTrainingSettingKey,
        fallback: T,
    ): T => (overrides[key] as T | undefined) ?? fallback;
    return [
        {
            key: "trainSteps",
            kind: "int",
            default: v("trainSteps", 2000),
            min: 100,
            max: 20000,
            step: 50,
        },
        {
            key: "trainLearningRate",
            kind: "float",
            default: v("trainLearningRate", 0.0001),
            min: 0.000001,
            max: 1,
            step: 0.00001,
        },
        {
            key: "trainRank",
            kind: "int",
            default: v("trainRank", 16),
            min: 4,
            max: 128,
        },
        {
            key: "trainAlpha",
            kind: "int",
            default: v("trainAlpha", 16),
            min: 1,
            max: 128,
        },
        {
            key: "trainResolution",
            kind: "select",
            default: v("trainResolution", "768"),
            options: AI_TRAINING_RESOLUTIONS,
        },
        {
            key: "trainBatch",
            kind: "int",
            default: v("trainBatch", 1),
            min: 1,
            max: 8,
        },
        {
            key: "trainOptimizer",
            kind: "select",
            default: v("trainOptimizer", "adamw8bit"),
            options: AI_TRAINING_OPTIMIZERS,
        },
        {
            key: "trainFocus",
            kind: "select",
            default: v("trainFocus", "balanced"),
            options: AI_TRAINING_FOCUS,
        },
        {
            key: "trainCaptionDropout",
            kind: "float",
            default: v("trainCaptionDropout", 0.05),
            min: 0,
            max: 0.5,
            step: 0.01,
        },
        {
            key: "trainSaveEvery",
            kind: "int",
            default: v("trainSaveEvery", 250),
            min: 50,
            max: 5000,
            step: 50,
        },
        // Тестовые фото — на каждом чекпоинте, начиная с шага trainSampleStart (раньше — дорого и бесполезно)
        {
            key: "trainSamples",
            kind: "boolean",
            default: v("trainSamples", true),
        },
        {
            key: "trainSampleStart",
            kind: "int",
            default: v("trainSampleStart", 500),
            min: 0,
            max: 20000,
            step: 50,
        },
        {
            key: "trainQuantize",
            kind: "boolean",
            default: v("trainQuantize", true),
            lockedByDefault: true,
        },
        {
            key: "trainLowVram",
            kind: "boolean",
            default: v("trainLowVram", true),
            lockedByDefault: true,
        },
        // Подписи прогоняются через текстовый кодировщик один раз до обучения, и он выгружается —
        // иначе он весь процесс занимает видеопамять (Krea 2 на 20 ГБ без этого не влезает)
        {
            key: "trainCacheText",
            kind: "boolean",
            default: v("trainCacheText", true),
        },
    ];
};

// ── Загрузчики для версий весов ──────────────────────────────────────────────

/** Diffusion model из .gguf (узел ComfyUI-GGUF, папка diffusion_models) */
export const ggufUnet = (name: string): WeightsNode => ({
    class_type: "UnetLoaderGGUF",
    inputs: { unet_name: name },
});

/** Текстовый энкодер из .gguf (узел ComfyUI-GGUF, папка text_encoders) */
export const ggufClip = (name: string, type: string): WeightsNode => ({
    class_type: "CLIPLoaderGGUF",
    inputs: { clip_name: name, type },
});

/** Diffusion model из .safetensors (BF16 / INT8 / FP8) */
export const unetLoader = (name: string): WeightsNode => ({
    class_type: "UNETLoader",
    inputs: { unet_name: name, weight_dtype: "default" },
});

/** Текстовый энкодер из .safetensors */
export const clipLoader = (name: string, type: string): WeightsNode => ({
    class_type: "CLIPLoader",
    inputs: { clip_name: name, type, device: "default" },
});

export const vaeLoader = (name: string): WeightsNode => ({
    class_type: "VAELoader",
    inputs: { vae_name: name },
});

/**
 * Слоты-загрузчики шаблона (версии весов в базе задают по ним файлы): какие ноды грузят
 * модель / энкодер / VAE и тип энкодера. .gguf — загрузчики ComfyUI-GGUF.
 * Обязателен файл модели; у шаблонов без модели (подписи) — энкодера
 */
export function loaderSlots(
    nodes: { model?: string; clip?: string; vae?: string },
    clipType: string,
): Partial<Record<LoaderSlotName, LoaderSlot>> {
    const slots: Partial<Record<LoaderSlotName, LoaderSlot>> = {};
    if (nodes.model) {
        slots.model = {
            node: nodes.model,
            folder: "diffusion_models",
            required: true,
            make: (f) => (f.endsWith(".gguf") ? ggufUnet(f) : unetLoader(f)),
        };
    }
    if (nodes.clip) {
        slots.clip = {
            node: nodes.clip,
            folder: "text_encoders",
            required: !nodes.model,
            make: (f) =>
                f.endsWith(".gguf")
                    ? ggufClip(f, clipType)
                    : clipLoader(f, clipType),
        };
    }
    if (nodes.vae) {
        slots.vae = {
            node: nodes.vae,
            folder: "vae",
            make: (f) => vaeLoader(f),
        };
    }
    return slots;
}

export const file = (folder: WeightsFolder, name: string) => ({
    folder,
    name,
});
