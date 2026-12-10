import z from "zod";
import { getMessageKey } from "../../../i18n";
import {
    LORA_STRENGTH_DEFAULT,
    LORA_STRENGTH_MAX,
    LORA_STRENGTH_MIN,
    MODEL_LORA_FILE_MAX,
    MODEL_LORA_NAME_MAX,
    MODEL_LORA_NOTE_MAX,
    MODEL_LORA_TRIGGER_MAX,
    MODEL_LORA_TRIGGER_NOTE_MAX,
    MODEL_LORA_TRIGGERS_MAX,
    MODEL_LORA_URL_MAX,
} from "../../constants";

const Required = getMessageKey("form.required");

/** Триггер-слово и заметка к нему (заметка — по желанию) */
export const LoraTriggerSchema = z.object({
    word: z
        .string()
        .trim()
        .min(1, Required)
        .max(MODEL_LORA_TRIGGER_MAX, getMessageKey("form.modelLora.tooLong")),
    note: z
        .string()
        .trim()
        .max(
            MODEL_LORA_TRIGGER_NOTE_MAX,
            getMessageKey("form.modelLora.tooLong"),
        )
        .optional(),
});

/**
 * Добавить / изменить загруженную LoRA. Файл — как его видит ComfyUI («папка/имя.safetensors»);
 * может ещё не лежать на GPU-машине (тогда LoRA помечена «файла нет», выбрать её нельзя)
 */
export const SaveModelLoraSchema = z.object({
    file: z
        .string()
        .trim()
        .min(1, Required)
        .max(MODEL_LORA_FILE_MAX, getMessageKey("form.modelLora.tooLong"))
        // Как у ComfyUI: разделитель — «/», без «..» и абсолютных путей
        .transform((v) => v.replace(/\\/g, "/").replace(/^\/+/, ""))
        .refine(
            (v) => !v.split("/").includes(".."),
            getMessageKey("form.modelLora.file.invalid"),
        ),
    name: z
        .string()
        .trim()
        .min(1, Required)
        .max(MODEL_LORA_NAME_MAX, getMessageKey("form.modelLora.tooLong")),
    note: z
        .string()
        .trim()
        .max(MODEL_LORA_NOTE_MAX, getMessageKey("form.modelLora.tooLong"))
        .optional(),
    strength: z.coerce
        .number()
        .min(LORA_STRENGTH_MIN, getMessageKey("form.modelLora.strength"))
        .max(LORA_STRENGTH_MAX, getMessageKey("form.modelLora.strength"))
        .default(LORA_STRENGTH_DEFAULT),
    triggers: z
        .array(LoraTriggerSchema)
        .max(MODEL_LORA_TRIGGERS_MAX)
        .default([]),
    sourceUrl: z
        .union([
            z.literal(""),
            z
                .url(getMessageKey("form.modelLora.url"))
                .max(
                    MODEL_LORA_URL_MAX,
                    getMessageKey("form.modelLora.tooLong"),
                ),
        ])
        .optional(),
});

export type SaveModelLoraDtoInput = z.input<typeof SaveModelLoraSchema>;
export type SaveModelLoraDtoOutput = z.infer<typeof SaveModelLoraSchema>;

/** Вид LoRA: загруженная (страница модели) или обученная на сайте (вкладка «LoRA» персоны) */
export const LORA_KINDS = ["MODEL", "PERSONA"] as const;
export type LoraKind = (typeof LORA_KINDS)[number];

/** Выбранная в генерации LoRA и её сила */
export const LoraPickSchema = z.object({
    kind: z.enum(LORA_KINDS),
    id: z.uuid(),
    strength: z.coerce
        .number()
        .min(LORA_STRENGTH_MIN, getMessageKey("form.modelLora.strength"))
        .max(LORA_STRENGTH_MAX, getMessageKey("form.modelLora.strength")),
});

export type LoraPick = z.infer<typeof LoraPickSchema>;

/** Снимок LoRA в задаче генерации: что и с какой силой подключать в ComfyUI */
export const LoraFileSchema = LoraPickSchema.extend({
    name: z.string(),
    /** lora_name для ComfyUI («папка/файл.safetensors») */
    file: z.string().min(1),
});

export type LoraFile = z.infer<typeof LoraFileSchema>;
