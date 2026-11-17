import { fibo2EditTurboWorkflow } from "@/modules/ai-models/registry/fibo2-edit-turbo/workflow";
import { defineModel } from "@/modules/ai-models/registry/types";

export const fibo2EditTurbo = defineModel({
    id: "fibo2-edit-turbo",
    name: "Fibo 2.0 Edit Turbo",
    description:
        "Быстрая правка по фото (Bria, 8B, окт. 2026): 4 шага. №2 среди открытых моделей правки. Для «Дополнить» — смена одежды, фона, деталей.",
    strengths: [
        "№2 среди открытых в правке",
        "4 шага — быстрее FLUX 3 Klein",
        "Энкодер и VAE общие с FLUX 3 Klein",
    ],
    capabilities: ["IMAGE_EDIT"],
    license: "CC BY-NC 4.0 (только некоммерческая)",
    variants: {
        nvidia: {
            status: "ok",
            vramGb: 26,
            diskGb: 25.7,
            speed: "fast",
            note: "BF16: модель 16,45 + энкодер 8,9 ГБ",
        },
        mac: {
            status: "ok",
            vramGb: 14,
            diskGb: 8.4,
            speed: "medium",
            secondsPerImage: 155,
            note: "INT8 (8,4 ГБ; энкодер и VAE — общие с FLUX 3 Klein). ≈2,5 мин на фото на M5. С одним фото правит «пиксель в пиксель»: одежда и фон — хорошо, новая поза — хуже",
        },
    },
    workflow: fibo2EditTurboWorkflow,
});
