import z from "zod";
import { PersonaName, PersonaNote } from "../../fields";

export const CreatePersonaSchema = z.object({
    name: PersonaName,
    note: PersonaNote,
});

export type CreatePersonaDtoInput = z.input<typeof CreatePersonaSchema>;
export type CreatePersonaDtoOutput = z.infer<typeof CreatePersonaSchema>;

export const UpdatePersonaSchema = z.object({
    name: PersonaName.optional(),
    note: PersonaNote,
    /** updatedAt из последнего чтения: если запись успели изменить — 409 */
    updatedAt: z.iso.datetime(),
});

/** Сделать обложкой персоны фото из её набора */
export const PersonaAvatarFromDatasetSchema = z.object({
    datasetImageId: z.uuid(),
});

export type PersonaAvatarFromDatasetDtoOutput = z.infer<
    typeof PersonaAvatarFromDatasetSchema
>;

export type UpdatePersonaDtoInput = z.input<typeof UpdatePersonaSchema>;
export type UpdatePersonaDtoOutput = z.infer<typeof UpdatePersonaSchema>;
