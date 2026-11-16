import z from "zod";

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
