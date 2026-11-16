import { defineModel } from "@/modules/ai-models/registry/types";
import { zImageTurboWorkflow } from "@/modules/ai-models/registry/z-image-turbo/workflow";

export const zImageTurbo = defineModel({
    id: "z-image-turbo",
    name: "Z-Image Turbo",
    description:
        "Быстрая модель для генерации фото по тексту. Первая модель для разработки.",
    strengths: [
        "Отличный реализм кожи",
        "Мало шагов — быстрая генерация",
        "Подходит для частой генерации",
    ],
    capabilities: ["TEXT_TO_IMAGE"],
    license: "Apache 2.0",
    variants: {
        nvidia: {
            status: "ok",
            vramGb: 16,
            diskGb: 21,
            speed: "fast",
            secondsPerImage: 10,
        },
        mac: {
            status: "ok",
            vramGb: 13,
            diskGb: 12,
            speed: "medium",
            secondsPerImage: 75,
            note: "Сжатая версия Q8 (GGUF): ≈12 ГБ весов. На M5 24 ГБ — около 70 с за 1024×1024; для черновиков быстрее 768×768",
        },
    },
    workflow: zImageTurboWorkflow,
});
