import z from "zod";
import { PersonaName, PersonaNote } from "../../fields";
import { MODEL_PURPOSES } from "../../../dto/PersonaModelDto";
import { getMessageKey } from "../../../i18n";
import { TRIGGER_WORD_PATTERN } from "../../../utils/triggerWord";

const Required = getMessageKey("form.required");
const BaseModelId = z.string({ error: Required }).trim().min(1, Required);
/** Пусто — API сгенерирует по имени персоны */
const TriggerWord = z
    .string()
    .trim()
    .toLowerCase()
    .refine(
        (v) => v === "" || TRIGGER_WORD_PATTERN.test(v),
        getMessageKey("form.personaModel.triggerWord.invalid"),
    )
    .optional();
/** Набор обязателен при создании; «без набора» модель бывает, только если набор удалили */
const DatasetId = z.uuid({ error: Required });

export const CreatePersonaModelSchema = z.object({
    name: PersonaName,
    note: PersonaNote,
    purpose: z.enum(MODEL_PURPOSES).default("PHOTO"),
    baseModelId: BaseModelId,
    datasetId: DatasetId,
    triggerWord: TriggerWord,
});

export type CreatePersonaModelDtoInput = z.input<
    typeof CreatePersonaModelSchema
>;
export type CreatePersonaModelDtoOutput = z.infer<
    typeof CreatePersonaModelSchema
>;

/**
 * Базовую модель и назначение можно менять, пока модель не обучалась:
 * обученная LoRA работает только со своей базовой моделью (проверяет API).
 */
export const UpdatePersonaModelSchema = z.object({
    name: PersonaName.optional(),
    note: PersonaNote,
    purpose: z.enum(MODEL_PURPOSES).optional(),
    baseModelId: BaseModelId.optional(),
    /** Сменить набор; отвязать нельзя */
    datasetId: DatasetId.optional(),
    triggerWord: TriggerWord,
    /** updatedAt из последнего чтения: если модель успели изменить — 409 */
    updatedAt: z.iso.datetime(),
});

export type UpdatePersonaModelDtoInput = z.input<
    typeof UpdatePersonaModelSchema
>;
export type UpdatePersonaModelDtoOutput = z.infer<
    typeof UpdatePersonaModelSchema
>;
