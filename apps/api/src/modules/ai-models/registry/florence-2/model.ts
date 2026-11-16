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
    variants: {
        nvidia: { status: "ok", vramGb: 2, diskGb: 3.3, speed: "fast" },
        mac: { status: "ok", vramGb: 2, diskGb: 3.3, speed: "fast" },
    },
    workflow: florence2Workflow,
});
