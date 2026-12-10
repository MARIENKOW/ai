import z from "zod";
import { PersonaName, PersonaNote } from "../../fields";
import { getMessageKey } from "../../../i18n";
import { TRIGGER_WORD_PATTERN } from "../../../utils/triggerWord";
import { AiModelConfigSchema } from "../aiModel/AiModelSchema";
import {
    DATASET_MAX_IMAGES,
    LORA_SAMPLE_PROMPTS_MAX,
    LORA_STRENGTH_MAX,
    LORA_STRENGTH_MIN,
} from "../../constants";

const Required = getMessageKey("form.required");
/** Пусто — API сгенерирует по имени персоны */
const TriggerWord = z
    .string()
    .trim()
    .toLowerCase()
    .refine(
        (v) => v === "" || TRIGGER_WORD_PATTERN.test(v),
        getMessageKey("form.lora.triggerWord.invalid"),
    )
    .optional();

/** Проверочные промпты тестовых фото: пусто — по умолчанию (с триггер-словом) */
const SamplePrompts = z
    .array(z.string().trim().min(1, Required))
    .max(LORA_SAMPLE_PROMPTS_MAX);

/**
 * «Обучить LoRA» — как генерация: базовая модель, набор, триггер-слово, настройки обучения
 * («Настроить» — изменения только на этот запуск поверх личных значений), проверочные промпты.
 * Создание сразу ставит задачу «Обучение LoRA».
 */
export const CreateLoraSchema = z.object({
    name: PersonaName,
    note: PersonaNote,
    baseModelId: z.string({ error: Required }).trim().min(1, Required),
    datasetId: z.uuid({ error: Required }),
    triggerWord: TriggerWord,
    /** Пусто — по умолчанию (с триггер-словом) */
    samplePrompts: SamplePrompts.optional(),
    settings: AiModelConfigSchema.optional(),
});

export type CreateLoraDtoInput = z.input<typeof CreateLoraSchema>;
export type CreateLoraDtoOutput = z.infer<typeof CreateLoraSchema>;

/** Имя, заметка и какой чекпоинт — «наша LoRA» (null — последний) */
export const UpdateLoraSchema = z.object({
    name: PersonaName.optional(),
    note: PersonaNote,
    selectedStep: z.number().int().positive().nullable().optional(),
    /** Сила по умолчанию в генерации */
    strength: z
        .number()
        .min(LORA_STRENGTH_MIN)
        .max(LORA_STRENGTH_MAX)
        .optional(),
});

export type UpdateLoraDtoInput = z.input<typeof UpdateLoraSchema>;
export type UpdateLoraDtoOutput = z.infer<typeof UpdateLoraSchema>;

/** Параметры задачи «Обучение LoRA»: LoRA и всё, с чем учим, — снимком на момент запуска */
export const TrainLoraTaskParamsSchema = z.object({
    loraId: z.uuid(),
    baseModelId: z.string().min(1),
    triggerWord: z.string().min(1),
    datasetId: z.uuid(),
    datasetName: z.string(),
    images: z
        .array(z.object({ imageId: z.uuid(), caption: z.string() }))
        .min(1)
        .max(DATASET_MAX_IMAGES),
    config: AiModelConfigSchema,
    samplePrompts: SamplePrompts,
});

export type TrainLoraTaskParams = z.infer<typeof TrainLoraTaskParamsSchema>;
