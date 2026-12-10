"use client";

import { useTranslations } from "next-intl";
import {
    AI_MODEL_SETTING_KEYS,
    AiModelConfig,
    AiModelDto,
} from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { formatSettingValue } from "@/components/aiModels/settingValue";

/**
 * С какими настройками модели сделано фото / подпись (снимок задачи):
 * «Версия весов: GGUF Q8 · Шаги: 8 · CFG: 1 · …». Пусто (старые фото) — ничего
 */
export function AiModelConfigLine({
    config,
    model,
}: {
    config: AiModelConfig;
    /** Для названия версии весов; нет — показываем id */
    model?: AiModelDto;
}) {
    const t = useTranslations();
    const parts = AI_MODEL_SETTING_KEYS.filter(
        (k) => config[k] !== undefined,
    ).map(
        (k) =>
            `${t(`pages.admin.aiModels.settings.${k}.label` as never)}: ${formatSettingValue(model, k, config[k]!, t as never)}`,
    );
    if (parts.length === 0) return null;
    return (
        <StyledTypography
            variant="caption"
            color="text.disabled"
            sx={{ wordBreak: "break-word" }}
        >
            {t("pages.admin.personas.photos.generate.settingsUsed")}:{" "}
            {parts.join(" · ")}
        </StyledTypography>
    );
}
