import { defineModel } from "@/modules/ai-models/registry/types";

export const minimaxH3Image = defineModel({
    id: "minimax-h3-image",
    name: "MiniMax H3-Image",
    description:
        "№1 среди открытых моделей и в генерации, и в правке (нояб. 2026): 33.1B, 6 шагов, до 16 референсов, до 4K.",
    strengths: [
        "Лучшая открытая модель (генерация и правка)",
        "До 16 референсов",
        "До ≈16 Мп за один проход",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT"],
    license:
        "MiniMax-H3-Image Community License: исключает США и ЕС, порог $1M выручки",
    variants: {
        nvidia: {
            status: "ok",
            vramGb: 80,
            diskGb: 135,
            speed: "medium",
            note: "BF16 + энкодер Qwen3-VL-32B; нужна большая карта (RunPod)",
        },
        mac: {
            status: "unsupported",
            note: "33B + энкодер 32B — не помещается в память Mac",
        },
    },
});
