import { defineModel } from "@/modules/ai-models/registry/types";

export const zImage = defineModel({
    id: "z-image",
    name: "Z-Image (base)",
    description:
        "Недистиллированная версия Z-Image — основа для обучения LoRA персон. Генерирует тоже, но медленнее Turbo.",
    strengths: [
        "Подходит для обучения LoRA",
        "Полный контроль: CFG и негативный промпт",
        "Реализм кожи как у Turbo",
    ],
    capabilities: ["LORA_TRAINING", "TEXT_TO_IMAGE"],
    license: "Apache 2.0",
    variants: {
        nvidia: { status: "ok", vramGb: 17, diskGb: 21, speed: "medium" },
        mac: {
            status: "experimental",
            vramGb: 16,
            diskGb: 21,
            speed: "slow",
            note: "Обучение через MPS — экспериментально: меньше разрешение и шагов, очень медленно",
        },
    },
});
