/** Триггер-слово LoRA: латиница в нижнем регистре, цифры, «_»; 3–32 символа */
export const TRIGGER_WORD_PATTERN = /^[a-z][a-z0-9_]{2,31}$/;

const TRANSLIT: Record<string, string> = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    ґ: "g",
    д: "d",
    е: "e",
    ё: "e",
    є: "ye",
    ж: "zh",
    з: "z",
    и: "i",
    і: "i",
    ї: "yi",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sch",
    ъ: "",
    ы: "y",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya",
};

/**
 * Предложение триггер-слова по имени персоны: «Амина» → «amina_k7x».
 * Случайный хвост делает слово редким — модель не путает его с обычным словом.
 */
export function suggestTriggerWord(
    name: string,
    random: () => number = Math.random,
): string {
    const base = [...name.toLowerCase()]
        .map((ch) => TRANSLIT[ch] ?? ch)
        .join("")
        .replace(/[^a-z0-9]+/g, "")
        .replace(/^[0-9]+/, "")
        .slice(0, 20);
    const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
    const tail = Array.from(
        { length: 3 },
        () => alphabet[Math.floor(random() * alphabet.length)],
    ).join("");
    return `${base || "persona"}_${tail}`;
}
