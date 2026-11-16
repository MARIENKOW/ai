import { defineModel } from "@/modules/ai-models/registry/types";

export const flux2Dev = defineModel({
    id: "flux-2-dev",
    name: "FLUX.2 [dev]",
    description:
        "Крупная модель с максимальной детализацией: генерация и редактирование по нескольким референсам.",
    strengths: [
        "Максимальная детализация и фотореализм",
        "Редактирование по нескольким референсам",
    ],
    capabilities: ["TEXT_TO_IMAGE", "IMAGE_EDIT"],
    variants: {
        nvidia: { status: "ok", vramGb: 24, speed: "slow" },
        mac: {
            status: "unsupported",
            note: "32B параметров — не помещается в память Mac",
        },
    },
});
