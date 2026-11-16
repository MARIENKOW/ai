import { defineModel } from "@/modules/ai-models/registry/types";

export const florence2 = defineModel({
    id: "florence-2",
    name: "Florence-2",
    description: "Лёгкая модель для быстрых подписей к фото датасета.",
    strengths: ["Очень лёгкая", "Быстрые подписи"],
    capabilities: ["CAPTION"],
    license: "MIT",
    variants: {
        nvidia: { status: "ok", vramGb: 2, diskGb: 1.5, speed: "fast" },
        mac: { status: "ok", vramGb: 2, diskGb: 1.5, speed: "fast" },
    },
});
