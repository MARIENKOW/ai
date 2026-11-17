import { defineModel } from "@/modules/ai-models/registry/types";
import { zImageWorkflow } from "@/modules/ai-models/registry/z-image/workflow";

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
            status: "ok",
            vramGb: 16,
            diskGb: 7.2,
            speed: "slow",
            secondsPerImage: 400,
            note: "Сжатая версия Q8 (GGUF, ≈7,2 ГБ; энкодер и VAE общие с Turbo). 25 шагов, cfg 4: ≈6,5 мин за 832×1216 на M5 — для отдельных качественных фото, пакеты — на Turbo. Обучение LoRA на Mac — экспериментально",
        },
    },
    workflow: zImageWorkflow,
});
