import z from "zod";
import { DatasetCaption, PersonaName, PersonaNote } from "../../fields";
import { DATASET_MAX_IMAGES } from "../../constants";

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
});

export type UpdateDatasetImageDtoInput = z.input<
    typeof UpdateDatasetImageSchema
>;
export type UpdateDatasetImageDtoOutput = z.infer<
    typeof UpdateDatasetImageSchema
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

/** Поле формы загрузки (для ошибок валидации файлов) */
export type UploadDatasetImagesInput = { images: File[] };
