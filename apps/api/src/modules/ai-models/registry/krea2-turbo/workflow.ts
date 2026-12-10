import { ModelWorkflow } from "@/modules/ai-models/registry/types";
import textApi from "@/modules/ai-models/registry/krea2-turbo/text-to-image-api.json";
import prompts from "@/modules/ai-models/registry/krea2-turbo/upsampler-prompts.json";

/**
 * Krea 2 (шаблон для всех версий весов — Raw, Turbo, доработки): фото по тексту — по шаблону
 * ComfyUI «Krea-2: Text to Image» (подграф развёрнут). Файлы в JSON подменяют версии весов
 * (загрузчики 1/2/3 — слоты model/clip/vae, см. model.ts). 1 — модель, 2 — энкодер
 * Qwen3-VL-4B (тип krea2), 3 — VAE Qwen-Image, 4 — промпт, 5 — негатив (CLIPTextEncode),
 * 6 — размер, 7 — KSampler, 8 — декодер, 9 — сохранение.
 *
 * Негатив настоящий: у Raw (cfg 4,5) он работает; у Turbo cfg 1 — при cfg 1 ComfyUI негатив
 * не считает вовсе, картинка та же, что с «пустым» (ConditioningZeroOut). Поле «Чего не надо»
 * в окне — только при cfg > 1.
 *
 * Расширитель промпта — как в шаблоне: инструкция + текст пользователя (StringConcatenate)
 * → TextGenerate на том же энкодере (нода 2) — лишней памяти и файлов не нужно.
 * TextGenerate: 512 токенов, temperature 0,7, top_k 64, top_p 0,95, min_p 0,05,
 * repetition 1,05, без «thinking».
 */
export const krea2TurboTextWorkflow: ModelWorkflow = {
    api: textApi,
    // Работает при cfg > 1 (Raw); у Turbo (cfg 1) поле не показывается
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
        nodes: {
            up_instruction: {
                class_type: "PrimitiveStringMultiline",
                inputs: { value: prompts.instruction },
            },
            up_concat: {
                class_type: "StringConcatenate",
                inputs: {
                    string_a: ["up_instruction", 0],
                    string_b: "",
                    delimiter: "",
                },
            },
            up_gen: {
                class_type: "TextGenerate",
                inputs: {
                    clip: ["2", 0],
                    prompt: ["up_concat", 0],
                    max_length: 512,
                    sampling_mode: "on",
                    "sampling_mode.temperature": 0.7,
                    "sampling_mode.top_k": 64,
                    "sampling_mode.top_p": 0.95,
                    "sampling_mode.min_p": 0.05,
                    "sampling_mode.repetition_penalty": 1.05,
                    "sampling_mode.seed": 0,
                    "sampling_mode.presence_penalty": 0,
                    thinking: false,
                    use_default_template: true,
                },
            },
        },
        generator: "up_gen",
        // Текст пользователя — после инструкции
        entry: { node: "up_concat", input: "string_b" },
    },
    // Цепочка LoRA, выбранных в генерации (загруженные и обученные), — после модели
    loraAfter: "1",
};
