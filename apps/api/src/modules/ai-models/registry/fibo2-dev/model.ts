import { defineModel } from "@/modules/ai-models/registry/types";

export const fibo2Dev = defineModel({
    id: "fibo2-dev",
    name: "Fibo 2.0 Dev",
    description:
        "Полная версия Fibo 2.0 (Bria, 8B): генерация и правка, 50 шагов, cfg 5; основа для дообучения. №4 в генерации среди открытых.",
    strengths: [
        "Генерация и правка в одной модели",
        "Промпт — структурированный JSON (VGL)",
        "Основа для LoRA",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT", "LORA_TRAINING"],
    license: "CC BY-NC 4.0 (только некоммерческая)",
    variants: {
        nvidia: { status: "ok", vramGb: 26, diskGb: 25.7, speed: "medium" },
        mac: {
            status: "experimental",
            vramGb: 14,
            diskGb: 8.4,
            speed: "slow",
            note: "INT8 8,4 ГБ (энкодер и VAE общие с Edit Turbo); 50 шагов — очень медленно",
        },
    },
});
