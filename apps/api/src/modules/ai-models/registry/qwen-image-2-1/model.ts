import { defineModel } from "@/modules/ai-models/registry/types";

export const qwenImage21 = defineModel({
    id: "qwen-image-2-1",
    name: "Qwen-Image 2.1",
    description:
        "Генерация и правка в одной модели (7B, сент. 2026): до 10 референсов, правка по маске, лучший текст на картинке. №2 в генерации и №3 в правке среди открытых.",
    strengths: [
        "Лучший текст на картинке",
        "Правка по маске и до 10 референсов",
        "Вторая модель для «Дополнить» на NVIDIA",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT"],
    license: "Некоммерческая (Qwen-Image-2.1)",
    variants: {
        nvidia: { status: "ok", vramGb: 25, speed: "medium" },
        mac: {
            status: "experimental",
            vramGb: 20,
            speed: "slow",
            note: "Int8 ≈7 ГБ + энкодер Qwen3-VL-8B; на 24 ГБ — на грани памяти и очень медленно",
        },
    },
});
