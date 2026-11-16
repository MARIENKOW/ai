import { defineModel } from "@/modules/ai-models/registry/types";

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
        nvidia: { status: "ok", vramGb: 16, diskGb: 21, speed: "fast" },
        mac: {
            status: "ok",
            vramGb: 13,
            diskGb: 21,
            speed: "medium",
            note: "На 24 ГБ общей памяти работает, но лучше закрыть тяжёлые приложения",
        },
    },
});
