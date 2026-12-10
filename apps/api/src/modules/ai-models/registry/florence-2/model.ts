import { florence2Workflow } from "@/modules/ai-models/registry/florence-2/workflow";
import { defineModel } from "@/modules/ai-models/registry/types";

export const florence2 = defineModel({
    id: "florence-2",
    name: "Florence-2 PromptGen",
    description:
        "Florence-2-large-PromptGen v2.0 (MiaoshouAI): подписи к фото для обучения и промпт по фото для генерации.",
    strengths: [
        "Лёгкая",
        "Подпись или промпт по фото",
        "Быстро после первой загрузки",
    ],
    capabilities: ["CAPTION"],
    license: "MIT",
    weights: [
        {
            id: "fp16",
            label: "FP16",
            files: [],
            autoDownload: true,
            nodes: {
                "2": {
                    class_type: "DownloadAndLoadFlorence2Model",
                    inputs: {
                        model: "MiaoshouAI/Florence-2-large-PromptGen-v2.0",
                        precision: "fp16",
                        convert_to_safetensors: false,
                    },
                },
            },
        },
    ],
    settings: [
        {
            // Florence2Run разрешает 1–4096; длиннее 1024 подписи не бывают
            key: "maxTokens",
            kind: "int",
            default: 256,
            min: 16,
            max: 1024,
        },
        {
            // Florence2Run разрешает 1–64; больше 10 — только медленнее
            key: "numBeams",
            kind: "int",
            default: 3,
            min: 1,
            max: 10,
        },
        {
            // false — одно фото → всегда один и тот же текст
            key: "doSample",
            kind: "boolean",
            default: false,
        },
    ],
    workflows: { CAPTION: florence2Workflow },
});
