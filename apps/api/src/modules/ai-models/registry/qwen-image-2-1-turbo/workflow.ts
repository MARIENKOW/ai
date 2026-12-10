import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import textApi from "@/modules/ai-models/registry/qwen-image-2-1-turbo/text-to-image-api.json";
import api from "@/modules/ai-models/registry/qwen-image-2-1-turbo/workflow-api.json";
import {
    qwenEditUpsampler,
    qwenTextUpsampler,
} from "@/modules/ai-models/registry/qwen-image-2-1/upsampler";

/**
 * Qwen-Image 2.1 Turbo: фото по тексту — по шаблону ComfyUI «Qwen Image 2.1 Turbo: Text to
 * Image». Как у полной модели, но сэмплирование своё: 12 — ManualSigmas (8 шагов,
 * расписание дистилляции), 13 — KSamplerSelect (euler), 14 — RandomNoise (seed),
 * 15 — CFGGuider (cfg 1), 7 — SamplerCustomAdvanced. Шаги и cfg задаёт само расписание —
 * в настройки не вынесены. 1/2/3 — загрузчики (BF16 в файле), 11 — KV-кэш, 4 — энкодер,
 * 6 — размер, 8 — декодер, 9 — сохранение.
 */
export const qwenImage21TurboTextWorkflow: ModelWorkflow = {
    api: textApi,
    // cfg 1 зашит в расписание — негатив не считается
    supportsNegative: false,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        width: { node: "6", input: "width" },
        height: { node: "6", input: "height" },
        batchSize: { node: "6", input: "batch_size" },
        seed: { node: "14", input: "noise_seed" },
    },
    settings: {
        sampler: { node: "13", input: "sampler_name" },
    },
    upsampler: qwenTextUpsampler,
    loraAfter: "1",
};

/**
 * Qwen-Image 2.1 Turbo: правка по фото («Дополнить») — по шаблону «Qwen Image 2.1 Turbo:
 * Image Edit». 10 — Load Image (референс 1), 4 — энкодер с VAE (образцы images.image_1…,
 * ≈1 Мп), латент — по размеру первого фото; сэмплирование — как в фото по тексту (8 шагов).
 */
export const qwenImage21TurboEditWorkflow: ModelWorkflow = {
    api,
    supportsNegative: false,
    inputs: {
        prompt: { node: "4", input: "prompt" },
        seed: { node: "14", input: "noise_seed" },
    },
    settings: {
        sampler: { node: "13", input: "sampler_name" },
    },
    references: {
        loadNode: "10",
        target: { node: "4", input: (i) => `images.image_${i + 1}` },
        token: (i) => `Picture ${i + 1}`,
        max: 4,
    },
    upsampler: qwenEditUpsampler,
    loraAfter: "1",
};
