"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import { useTranslations } from "next-intl";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTooltip } from "@/components/ui/StyledTooltip";

/**
 * Можно ли запускать модель: «Подключена» — есть воркфлоу ComfyUI;
 * «Не подключена» — есть только описание. hint — подсказка при наведении.
 */
export function AiModelStatusChip({
    connected,
    size = "small",
    hint = true,
}: {
    connected: boolean;
    size?: "small" | "medium";
    hint?: boolean;
}) {
    const t = useTranslations();
    const chip = (
        <StyledChip
            icon={connected ? <CheckCircleOutlineIcon /> : <LinkOffIcon />}
            label={t(
                connected
                    ? "pages.admin.aiModels.status.connected"
                    : "pages.admin.aiModels.status.notConnected",
            )}
            color={connected ? "success" : "default"}
            size={size}
            variant="outlined"
            sx={{
                flexShrink: 0,
                fontWeight: 600,
                ...(!connected && { color: "text.secondary" }),
            }}
        />
    );
    if (!hint) return chip;
    return (
        <StyledTooltip
            title={t(
                connected
                    ? "pages.admin.aiModels.status.connectedHint"
                    : "pages.admin.aiModels.status.notConnectedHint",
            )}
            placement="top"
        >
            {chip}
        </StyledTooltip>
    );
}
