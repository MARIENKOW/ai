import z from "zod";
import { DatasetCaption, PersonaName, PersonaNote } from "../../fields";
import {
    AUGMENT_MAX_REFERENCES,
    DESCRIBE_MODES,
    GENERATE_DEFAULT_SIZE,
    GENERATE_MAX_COUNT,
    GENERATE_MAX_LORAS,
    GENERATE_SIZE_KEYS,
} from "../../constants";
import { AiModelConfigSchema } from "../aiModel/AiModelSchema";
import { LoraFileSchema, LoraPickSchema } from "../aiModel/ModelLoraSchema";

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
    prompt: z.string().trim().min(1, "form.generate.promptRequired"),
    /** «Чего не надо» — учитывается только моделями с supportsNegative */
    negativePrompt: z.string().trim().optional(),
    count: z.coerce
        .number()
        .int()
        .min(1, "form.generate.countRange")
        .max(GENERATE_MAX_COUNT, "form.generate.countRange"),
    size: z.enum(GENERATE_SIZE_KEYS).default(GENERATE_DEFAULT_SIZE),
    /** Куда класть: текущий набор (по умолчанию) или «Запас» */
    datasetId: z.uuid().optional(),
    /** Пусто — модель «по умолчанию» для фото по тексту */
    modelId: z.string().trim().min(1).optional(),
    /**
     * Снимок настроек модели — только у «Повторить» (то, с чем запускали).
     * Обычно пусто: сервер берёт личные значения того, кто запускает
     */
    config: AiModelConfigSchema.optional(),
    /**
     * «Настроить» в форме: изменения только на этот запуск поверх личных значений.
     * Закрытые суперадмином менять нельзя (сервер откажет полем settings.<ключ>)
     */
    settings: AiModelConfigSchema.optional(),
    /** Выбранные LoRA (загруженные и обученные) с силой; пусто — без LoRA */
    loras: z
        .array(LoraPickSchema)
        .max(GENERATE_MAX_LORAS, "form.generate.lorasMax")
        .refine(
            (list) =>
                new Set(list.map((l) => `${l.kind}:${l.id}`)).size ===
                list.length,
        )
        .default([]),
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
        // Снимок настроек модели на момент создания (у старых задач нет — тогда «по умолчанию»)
        config: AiModelConfigSchema.optional(),
        /**
         * Снимок выбранных LoRA на момент создания: файл и сила («Повторить» повторит так же,
         * даже если у обученной LoRA потом выбрали другой чекпоинт)
         */
        loraFiles: z.array(LoraFileSchema).max(GENERATE_MAX_LORAS).optional(),
    });

export type GenerateDatasetImagesTaskParams = z.infer<
    typeof GenerateDatasetImagesTaskParamsSchema
>;

const DatasetImageIds = z
    .array(z.uuid())
    .min(1)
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

/** Перенос фото в другой набор той же персоны */
export const MoveDatasetImagesSchema = z.object({
    ids: DatasetImageIds,
    toDatasetId: z.uuid(),
});

export type MoveDatasetImagesDtoOutput = z.infer<
    typeof MoveDatasetImagesSchema
>;

/** Из общей папки — в набор персоны (любой своей; SUPERADMIN — любой) */
export const MoveSharedPhotosSchema = z.object({
    ids: DatasetImageIds,
    personaId: z.uuid(),
    toDatasetId: z.uuid(),
});

export type MoveSharedPhotosDtoOutput = z.infer<typeof MoveSharedPhotosSchema>;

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
    /** Снимок настроек модели — только у «Повторить»; обычно пусто (личные значения) */
    config: AiModelConfigSchema.optional(),
    /** «Настроить» в форме: изменения только на этот запуск (см. GenerateDatasetImagesSchema) */
    settings: AiModelConfigSchema.optional(),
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
        // Снимок настроек модели на момент создания (у старых задач нет — тогда «по умолчанию»)
        config: AiModelConfigSchema.optional(),
    });

export type DescribeDatasetImagesTaskParams = z.infer<
    typeof DescribeDatasetImagesTaskParamsSchema
>;

/** Поле формы загрузки (для ошибок валидации файлов) */
export type UploadDatasetImagesInput = { images: File[] };
