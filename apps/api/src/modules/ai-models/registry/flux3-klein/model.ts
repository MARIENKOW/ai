import { flux3KleinWorkflow } from "@/modules/ai-models/registry/flux3-klein/workflow";
import { defineModel } from "@/modules/ai-models/registry/types";

export const flux3Klein = defineModel({
    id: "flux3-klein",
    name: "FLUX 3 Image Klein",
    description:
        "Генерация и правка по фото в одной модели (5.6B, окт. 2026): до 10 референсов. Для «Дополнить» — новые позы и сцены той же персоны.",
    strengths: [
        "Новые позы и сцены по фото персоны",
        "До 10 референсов",
        "№3–4 среди открытых моделей (генерация и правка)",
    ],
    capabilities: ["IMAGE_EDIT"],
    license:
        "FLUX Kommunity License (некоммерческая; коммерция — до $5M выручки)",
    variants: {
        nvidia: {
            status: "ok",
            vramGb: 20,
            diskGb: 20.3,
            speed: "fast",
            note: "BF16 (модель 11,1 + энкодер 8,9 ГБ) и расширитель промпта Qwen3.5-9B — авторы советуют всегда",
        },
        mac: {
            status: "ok",
            vramGb: 12,
            diskGb: 11,
            speed: "slow",
            secondsPerImage: 270,
            note: "INT8: модель 5,8 + энкодер Qwen3-VL-4B 4,9 + VAE 0,3 ГБ. Без расширителя промпта (с ним — подкачка на 24 ГБ). ≈4,5 мин на фото на M5",
        },
    },
    workflow: flux3KleinWorkflow,
});
