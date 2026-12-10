import z from "zod";
import { getMessageKey } from "../../../i18n";
import {
    APPEARANCE_AGE_MAX,
    APPEARANCE_AGE_MIN,
    APPEARANCE_TEXT_MAX,
} from "../../constants";

/** Варианты черт паспорта внешности. Значения — ключи; подписи в i18n, английский текст для промптов — в APPEARANCE_PROMPT */
export const APPEARANCE_OPTIONS = {
    gender: ["female", "male"],
    look: [
        "european",
        "slavic",
        "east_asian",
        "south_asian",
        "latin",
        "african",
        "middle_eastern",
        "mixed",
    ],
    hairColor: [
        "black",
        "dark_brown",
        "light_brown",
        "blonde",
        "platinum",
        "red",
        "auburn",
        "gray",
        "pink",
        "blue",
    ],
    hairLength: ["buzz", "short", "shoulder", "long", "very_long"],
    hairType: ["straight", "wavy", "curly", "coily"],
    eyeColor: ["brown", "hazel", "green", "blue", "gray"],
    skinTone: ["fair", "light", "medium", "olive", "tan", "brown", "dark"],
    body: ["slim", "athletic", "average", "curvy", "muscular", "plus_size"],
} as const;

export type AppearanceOptionKey = keyof typeof APPEARANCE_OPTIONS;

/** Пустая строка из поля ввода = «не указано» */
const emptyToUndefined = (v: unknown) =>
    v === "" || v === null ? undefined : v;

/**
 * Выбор из списка; «Не указано» — поле не задано. Список отдаёт null (FormSelect с emptyOption),
 * старые данные — пустую строку: оба значат «убрать»
 */
const option = <K extends AppearanceOptionKey>(key: K) =>
    z
        .union([z.enum(APPEARANCE_OPTIONS[key]), z.literal(""), z.null()])
        .optional()
        .transform((v) => (v === "" || v === null ? undefined : v));

const text = z
    .string()
    .trim()
    .max(APPEARANCE_TEXT_MAX, getMessageKey("form.appearance.textMax"))
    .optional();

export const AppearanceSchema = z.object({
    gender: option("gender"),
    // Только взрослые: моложе 18 указать нельзя
    age: z.preprocess(
        emptyToUndefined,
        z.coerce
            .number()
            .int()
            .min(APPEARANCE_AGE_MIN, getMessageKey("form.appearance.ageMin"))
            .max(APPEARANCE_AGE_MAX, getMessageKey("form.appearance.ageMax"))
            .optional(),
    ),
    look: option("look"),
    hairColor: option("hairColor"),
    hairLength: option("hairLength"),
    hairType: option("hairType"),
    eyeColor: option("eyeColor"),
    skinTone: option("skinTone"),
    freckles: z.boolean().optional(),
    body: option("body"),
    /** Особые приметы: тату, родинки, пирсинг */
    marks: text,
    /** Стиль по умолчанию: одежда, макияж */
    style: text,
    extra: text,
    /** Своё описание для промпта — если заполнено, используется вместо собранного автоматически */
    customPrompt: z
        .string()
        .trim()
        .max(APPEARANCE_TEXT_MAX * 2, getMessageKey("form.appearance.textMax"))
        .optional(),
});

export type AppearanceInput = z.input<typeof AppearanceSchema>;
export type Appearance = z.infer<typeof AppearanceSchema>;

export const UpdatePersonaAppearanceSchema = z.object({
    appearance: AppearanceSchema,
    /** updatedAt из последнего чтения: если персону успели изменить — 409 */
    updatedAt: z.iso.datetime(),
});

export type UpdatePersonaAppearanceDtoInput = z.input<
    typeof UpdatePersonaAppearanceSchema
>;
export type UpdatePersonaAppearanceDtoOutput = z.infer<
    typeof UpdatePersonaAppearanceSchema
>;
