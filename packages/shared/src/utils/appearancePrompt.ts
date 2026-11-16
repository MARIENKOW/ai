import type { Appearance } from "../form/schema/persona/AppearanceSchema";

/** Английский текст черт для промпта (модели понимают английский лучше всего) */
const PROMPT = {
    gender: { female: "woman", male: "man" },
    look: {
        european: "european",
        slavic: "slavic",
        east_asian: "east asian",
        south_asian: "south asian",
        latin: "latina",
        african: "african",
        middle_eastern: "middle eastern",
        mixed: "mixed race",
    },
    hairColor: {
        black: "black",
        dark_brown: "dark brown",
        light_brown: "light brown",
        blonde: "blonde",
        platinum: "platinum blonde",
        red: "red",
        auburn: "auburn",
        gray: "gray",
        pink: "pink",
        blue: "blue",
    },
    hairLength: {
        buzz: "buzz cut",
        short: "short",
        shoulder: "shoulder-length",
        long: "long",
        very_long: "very long",
    },
    hairType: {
        straight: "straight",
        wavy: "wavy",
        curly: "curly",
        coily: "coily",
    },
    eyeColor: {
        brown: "brown",
        hazel: "hazel",
        green: "green",
        blue: "blue",
        gray: "gray",
    },
    skinTone: {
        fair: "fair",
        light: "light",
        medium: "medium",
        olive: "olive",
        tan: "tanned",
        brown: "brown",
        dark: "dark",
    },
    body: {
        slim: "slim build",
        athletic: "athletic build",
        average: "average build",
        curvy: "curvy figure",
        muscular: "muscular build",
        plus_size: "plus-size figure",
    },
} as const;

/**
 * Кусок промпта из паспорта внешности: «woman, 25 years old, european,
 * long wavy red hair, green eyes, fair skin with freckles, slim build, …».
 * Если задано своё описание (customPrompt) — возвращается оно.
 */
export function buildAppearancePrompt(
    a: Appearance | null | undefined,
): string {
    if (!a) return "";
    if (a.customPrompt?.trim()) return a.customPrompt.trim();

    const parts: string[] = [];
    if (a.gender) parts.push(PROMPT.gender[a.gender]);
    if (a.age) parts.push(`${a.age} years old`);
    if (a.look) parts.push(PROMPT.look[a.look]);

    if (a.hairLength === "buzz") {
        parts.push(
            [a.hairColor && PROMPT.hairColor[a.hairColor], "buzz cut"]
                .filter(Boolean)
                .join(" "),
        );
    } else if (a.hairColor || a.hairLength || a.hairType) {
        const hair = [
            a.hairLength && PROMPT.hairLength[a.hairLength],
            a.hairType && PROMPT.hairType[a.hairType],
            a.hairColor && PROMPT.hairColor[a.hairColor],
            "hair",
        ].filter(Boolean);
        parts.push(hair.join(" "));
    }

    if (a.eyeColor) parts.push(`${PROMPT.eyeColor[a.eyeColor]} eyes`);
    if (a.skinTone || a.freckles) {
        const skin = a.skinTone
            ? `${PROMPT.skinTone[a.skinTone]} skin`
            : "skin";
        parts.push(a.freckles ? `${skin} with freckles` : skin);
    }
    if (a.body) parts.push(PROMPT.body[a.body]);
    for (const free of [a.marks, a.style, a.extra]) {
        if (free?.trim()) parts.push(free.trim());
    }
    return parts.join(", ");
}
