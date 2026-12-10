import z from "zod";
import { AI_MODEL_SETTING_KEYS } from "../../../dto/AiModelDto";
import { getMessageKey } from "../../../i18n";

export const ToggleAiModelSchema = z.object({
    enabled: z.boolean(),
});

export type ToggleAiModelDtoInput = z.input<typeof ToggleAiModelSchema>;
export type ToggleAiModelDtoOutput = z.infer<typeof ToggleAiModelSchema>;

export const SetDefaultAiModelSchema = z.object({
    modelId: z.string().trim().min(1),
});

export type SetDefaultAiModelDtoInput = z.input<typeof SetDefaultAiModelSchema>;
export type SetDefaultAiModelDtoOutput = z.infer<
    typeof SetDefaultAiModelSchema
>;

/** Значение одной настройки модели (тип и границы проверяет сервер по реестру) */
const SettingValue = z.union([
    z.string().trim().min(1).max(100),
    z.number().finite(),
    z.boolean(),
]);

/**
 * Набор значений настроек модели: ключ из AI_MODEL_SETTING_KEYS → значение.
 * Используется как «снимок» в задаче (с чем запускали) и при «Повторить».
 */
export const AiModelConfigSchema = z.partialRecord(
    z.enum(AI_MODEL_SETTING_KEYS),
    SettingValue,
);

export type AiModelConfigDtoOutput = z.infer<typeof AiModelConfigSchema>;

/**
 * SUPERADMIN: значения «по умолчанию» и замки. null — вернуть как в реестре.
 * version — от последнего чтения (защита от правки в двух окнах)
 */
export const UpdateAiModelParamsSchema = z.object({
    values: z.partialRecord(
        z.enum(AI_MODEL_SETTING_KEYS),
        SettingValue.nullable(),
    ),
    locks: z.partialRecord(
        z.enum(AI_MODEL_SETTING_KEYS),
        z.boolean().nullable(),
    ),
    version: z.number().int().min(0),
    /** Какой версии весов настройки (выбор версии — общий); нет — версии по умолчанию */
    weightsId: z.string().min(1).optional(),
});

export type UpdateAiModelParamsDtoInput = z.input<
    typeof UpdateAiModelParamsSchema
>;
export type UpdateAiModelParamsDtoOutput = z.infer<
    typeof UpdateAiModelParamsSchema
>;

/** Админ: личные значения. null — сбросить к значению по умолчанию */
export const UpdateMyAiModelParamsSchema = z.object({
    values: z.partialRecord(
        z.enum(AI_MODEL_SETTING_KEYS),
        SettingValue.nullable(),
    ),
    /** Какой версии весов настройки; нет — моей выбранной версии */
    weightsId: z.string().min(1).optional(),
});

export type UpdateMyAiModelParamsDtoInput = z.input<
    typeof UpdateMyAiModelParamsSchema
>;
export type UpdateMyAiModelParamsDtoOutput = z.infer<
    typeof UpdateMyAiModelParamsSchema
>;

/** Своя настройка версии весов: есть ли у версии, стандартное значение, границы */
const VersionSettingSchema = z.object({
    enabled: z.boolean().optional(),
    default: SettingValue.optional(),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
});

/**
 * Добавить / изменить версию весов (SUPERADMIN): название, описание, файлы по слотам
 * шаблона модели (файла нет — как у версии по умолчанию), свои стандартные значения и
 * границы настроек. Сервер проверяет: файл обязательного слота есть, значения в границах
 */
export const SaveModelVersionSchema = z.object({
    label: z
        .string()
        .trim()
        .min(1, getMessageKey("form.required"))
        .max(100, getMessageKey("form.modelLora.tooLong")),
    description: z
        .string()
        .trim()
        .max(500, getMessageKey("form.modelLora.tooLong"))
        .optional(),
    files: z.object({
        model: z.string().trim().max(300).optional(),
        clip: z.string().trim().max(300).optional(),
        vae: z.string().trim().max(300).optional(),
    }),
    settings: z
        .partialRecord(
            z.enum(AI_MODEL_SETTING_KEYS).exclude(["weights"]),
            VersionSettingSchema,
        )
        .default({}),
    sourceUrl: z
        .union([
            z.literal(""),
            z
                .url(getMessageKey("form.modelLora.url"))
                .max(500, getMessageKey("form.modelLora.tooLong")),
        ])
        .optional(),
});

export type SaveModelVersionDtoInput = z.input<typeof SaveModelVersionSchema>;
export type SaveModelVersionDtoOutput = z.infer<typeof SaveModelVersionSchema>;
