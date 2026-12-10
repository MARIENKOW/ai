/** Ошибки полей сервера «values.steps» → { steps: ключ перевода } */
export function paramFieldErrors(error: unknown): Record<string, string> {
    const fields = (
        error as { data?: { fields?: Record<string, string[]> } } | null
    )?.data?.fields;
    if (!fields) return {};
    return Object.fromEntries(
        Object.entries(fields).map(([k, v]) => [
            k.replace(/^(values|locks|settings)\./, ""),
            v[0],
        ]),
    );
}

/** Ошибки «Настроить» после запуска: только settings.<ключ> → { ключ: ключ перевода } */
export function runSettingsErrors(error: unknown): Record<string, string> {
    const fields = (
        error as { data?: { fields?: Record<string, string[]> } } | null
    )?.data?.fields;
    if (!fields) return {};
    return Object.fromEntries(
        Object.entries(fields)
            .filter(([k]) => k.startsWith("settings."))
            .map(([k, v]) => [k.slice("settings.".length), v[0]]),
    );
}
