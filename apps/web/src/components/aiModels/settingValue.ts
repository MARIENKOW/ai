import {
    AiModelDto,
    AiModelSettingValue,
    isLoraSettingKey,
} from "@myorg/shared/dto";

type T = (key: never, values?: Record<string, unknown>) => string;

/** Значение настройки для показа: версия весов — её название, да/нет — «Вкл/Выкл» */
export function formatSettingValue(
    model: AiModelDto | undefined,
    key: string,
    value: AiModelSettingValue,
    t: T,
): string {
    if (key === "weights") {
        return (
            model?.weights.find((w) => w.id === value)?.label ?? String(value)
        );
    }
    // Сила LoRA 0 — выключена
    if (isLoraSettingKey(key) && value === 0) {
        return t("pages.admin.aiModels.params.off" as never);
    }
    if (typeof value === "boolean") {
        return t(
            (value
                ? "pages.admin.aiModels.params.on"
                : "pages.admin.aiModels.params.off") as never,
        );
    }
    return String(value);
}
