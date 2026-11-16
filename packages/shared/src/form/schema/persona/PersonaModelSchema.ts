import z from "zod";
import { PersonaName, PersonaNote } from "../../fields";
import { MODEL_PURPOSES } from "../../../dto/PersonaModelDto";

export const CreatePersonaModelSchema = z.object({
    name: PersonaName,
    note: PersonaNote,
    purpose: z.enum(MODEL_PURPOSES).default("PHOTO"),
    baseModelId: z.string().trim().min(1),
    datasetId: z.uuid().nullable().optional(),
});

export type CreatePersonaModelDtoInput = z.input<
    typeof CreatePersonaModelSchema
>;
export type CreatePersonaModelDtoOutput = z.infer<
    typeof CreatePersonaModelSchema
>;

/** Базовую модель менять нельзя: LoRA обучается под конкретную базовую модель */
export const UpdatePersonaModelSchema = z.object({
    name: PersonaName.optional(),
    note: PersonaNote,
    purpose: z.enum(MODEL_PURPOSES).optional(),
    /** null — отвязать набор */
    datasetId: z.uuid().nullable().optional(),
    /** updatedAt из последнего чтения: если модель успели изменить — 409 */
    updatedAt: z.iso.datetime(),
});

export type UpdatePersonaModelDtoInput = z.input<
    typeof UpdatePersonaModelSchema
>;
export type UpdatePersonaModelDtoOutput = z.infer<
    typeof UpdatePersonaModelSchema
>;
