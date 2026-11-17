import z from "zod";
import { DatasetCaption, PersonaName, PersonaNote } from "../../fields";
import {
    AUGMENT_MAX_REFERENCES,
    DATASET_MAX_IMAGES,
    DESCRIBE_MODES,
    GENERATE_DEFAULT_SIZE,
    GENERATE_MAX_COUNT,
    GENERATE_PROMPT_MAX_LENGTH,
    GENERATE_SIZE_KEYS,
} from "../../constants";

export const CreatePersonaDatasetSchema = z.object({
    name: PersonaName,
    note: PersonaNote,
});

export type CreatePersonaDatasetDtoInput = z.input<
    typeof CreatePersonaDatasetSchema
>;
export type CreatePersonaDatasetDtoOutput = z.infer<
    typeof CreatePersonaDatasetSchema
>;

export const UpdatePersonaDatasetSchema = z.object({
    name: PersonaName.optional(),
    note: PersonaNote,
    /** updatedAt из последнего чтения: если набор успели изменить — 409 */
    updatedAt: z.iso.datetime(),
});

export type UpdatePersonaDatasetDtoInput = z.input<
    typeof UpdatePersonaDatasetSchema
>;
export type UpdatePersonaDatasetDtoOutput = z.infer<
    typeof UpdatePersonaDatasetSchema
>;

export const UpdateDatasetImageSchema = z.object({
    caption: DatasetCaption,
    /**
     * «Сохранить как подпись» из «Описать фото»: id задачи описания. Если текст совпадает
     * с её результатом — подпись помечается «автоматической», иначе (поправили) — ручная
     */
    describeTaskId: z.uuid().optional(),
});

export type UpdateDatasetImageDtoInput = z.input<
    typeof UpdateDatasetImageSchema
>;
export type UpdateDatasetImageDtoOutput = z.infer<
    typeof UpdateDatasetImageSchema
>;

/** «Сгенерировать» в набор: окно на фронте и тело запроса */
export const GenerateDatasetImagesSchema = z.object({
    prompt: z
        .string()
        .trim()
        .min(1, "form.generate.promptRequired")
        .max(GENERATE_PROMPT_MAX_LENGTH, "form.generate.promptTooLong"),
    /** «Чего не надо» — учитывается только моделями с supportsNegative */
    negativePrompt: z
        .string()
        .trim()
        .max(GENERATE_PROMPT_MAX_LENGTH, "form.generate.promptTooLong")
        .optional(),
    count: z.coerce
        .number()
        .int()
        .min(1, "form.generate.countRange")
        .max(GENERATE_MAX_COUNT, "form.generate.countRange"),
    size: z.enum(GENERATE_SIZE_KEYS).default(GENERATE_DEFAULT_SIZE),
    /** Добавить к промпту паспорт внешности персоны */
    usePassport: z.boolean().default(true),
    /** Куда класть: текущий набор (по умолчанию) или «Запас» */
    datasetId: z.uuid().optional(),
    /** Пусто — модель «по умолчанию» для фото по тексту */
    modelId: z.string().trim().min(1).optional(),
});

export type GenerateDatasetImagesDtoInput = z.input<
    typeof GenerateDatasetImagesSchema
>;
export type GenerateDatasetImagesDtoOutput = z.infer<
    typeof GenerateDatasetImagesSchema
>;

/** Фото-референсы «Дополнить»: фото этого набора, без повторов */
const ReferenceIds = z
    .array(z.uuid())
    .min(1, "form.augment.referencesRequired")
    .max(AUGMENT_MAX_REFERENCES, "form.augment.referencesMax")
    .refine((ids) => new Set(ids).size === ids.length);

/**
 * «Дополнить»: новые фото той же персоны по 1–4 её фото (модель правки по фото).
 * Размер — как у первого референса (≈1 Мп), негатива нет (distilled-модели).
 */
export const AugmentDatasetImagesSchema = GenerateDatasetImagesSchema.omit({
    negativePrompt: true,
    size: true,
}).extend({
    referenceIds: ReferenceIds,
});

export type AugmentDatasetImagesDtoInput = z.input<
    typeof AugmentDatasetImagesSchema
>;
export type AugmentDatasetImagesDtoOutput = z.infer<
    typeof AugmentDatasetImagesSchema
>;

/**
 * Параметры задачи генерации: набор и модель уже выбраны и проверены.
 * referenceIds — «Дополнить» (модель правки по фото, фото помечаются AUGMENTED)
 */
export const GenerateDatasetImagesTaskParamsSchema =
    GenerateDatasetImagesSchema.extend({
        datasetId: z.uuid(),
        modelId: z.string().min(1),
        referenceIds: ReferenceIds.optional(),
    });

export type GenerateDatasetImagesTaskParams = z.infer<
    typeof GenerateDatasetImagesTaskParamsSchema
>;

const DatasetImageIds = z
    .array(z.uuid())
    .min(1)
    .max(DATASET_MAX_IMAGES)
    .refine((ids) => new Set(ids).size === ids.length);

/** Новый порядок: все id фото набора в нужной последовательности */
export const ReorderDatasetImagesSchema = z.object({
    ids: DatasetImageIds,
});

export type ReorderDatasetImagesDtoOutput = z.infer<
    typeof ReorderDatasetImagesSchema
>;

export const DeleteDatasetImagesSchema = z.object({
    ids: DatasetImageIds,
});

export type DeleteDatasetImagesDtoOutput = z.infer<
    typeof DeleteDatasetImagesSchema
>;

/** Перенос фото в другой набор той же персоны (или в «Запас») */
export const MoveDatasetImagesSchema = z.object({
    ids: DatasetImageIds,
    toDatasetId: z.uuid(),
});

export type MoveDatasetImagesDtoOutput = z.infer<
    typeof MoveDatasetImagesSchema
>;

/**
 * «Описать фото» (одно — в просмотре, или пачкой — «Подписать фото»):
 * save — записать результат в подпись фото; overwrite — и тем, у кого подпись уже есть
 */
export const DescribeDatasetImagesSchema = z.object({
    imageIds: DatasetImageIds,
    mode: z.enum(DESCRIBE_MODES).default("caption"),
    save: z.boolean().default(false),
    overwrite: z.boolean().default(false),
    /** Пусто — модель «по умолчанию» для подписей */
    modelId: z.string().trim().min(1).optional(),
});

export type DescribeDatasetImagesDtoInput = z.input<
    typeof DescribeDatasetImagesSchema
>;
export type DescribeDatasetImagesDtoOutput = z.infer<
    typeof DescribeDatasetImagesSchema
>;

/** Параметры задачи «Описать фото»: набор и модель выбраны, фото отобраны (без подписи — если не overwrite) */
export const DescribeDatasetImagesTaskParamsSchema =
    DescribeDatasetImagesSchema.extend({
        datasetId: z.uuid(),
        modelId: z.string().min(1),
    });

export type DescribeDatasetImagesTaskParams = z.infer<
    typeof DescribeDatasetImagesTaskParamsSchema
>;

/** Поле формы загрузки (для ошибок валидации файлов) */
export type UploadDatasetImagesInput = { images: File[] };
