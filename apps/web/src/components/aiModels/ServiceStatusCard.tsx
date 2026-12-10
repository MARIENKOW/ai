"use client";

import { ReactNode } from "react";
import { Box, CircularProgress } from "@mui/material";
import { alpha } from "@mui/material/styles";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useTranslations } from "next-intl";
import { relativeTime } from "@myorg/shared/utils";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { ClientDate } from "@/components/common/ClientDate";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";

interface Props {
    icon: ReactNode;
    /** Подпись сверху: «Движок генерации», «Обучение LoRA» */
    title: string;
    /** Пока не ответил первый раз — например «ComfyUI…» */
    pendingLabel: string;
    /** Заголовок по состоянию: «… подключён» / «… не отвечает» */
    label: string;
    pending: boolean;
    online: boolean;
    /** Подробности, когда отвечает (через «·») */
    facts: string[];
    /** Что делать, когда не отвечает */
    offlineHint: string;
    url?: string;
    checkedAt?: string;
    errorData?: Record<string, unknown> | null;
    refreshing: boolean;
    onRefresh: () => void;
}

/** Карточка «подключено / не отвечает» внешней программы (ComfyUI, AI-Toolkit) */
export function ServiceStatusCard({
    icon,
    title,
    pendingLabel,
    label,
    pending,
    online,
    facts,
    offlineHint,
    url,
    checkedAt,
    errorData,
    refreshing,
    onRefresh,
}: Props) {
    const t = useTranslations();
    const color = pending ? "info" : online ? "success" : "error";

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                alignItems: "center",
                gap: 2,
                p: 2,
                borderRadius: 3,
                border: "1px solid",
                borderColor: alpha(theme.palette[color].main, 0.4),
                bgcolor: alpha(theme.palette[color].main, 0.06),
                minWidth: 0,
            })}
        >
            <Box
                sx={(theme) => ({
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                    position: "relative",
                    color: `${color}.main`,
                    bgcolor: alpha(theme.palette[color].main, 0.12),
                })}
            >
                {pending ? <CircularProgress size={22} color="info" /> : icon}
                {!pending && (
                    <Box
                        sx={{
                            position: "absolute",
                            top: 6,
                            right: 6,
                            width: 9,
                            height: 9,
                            borderRadius: "50%",
                            bgcolor: `${color}.main`,
                            boxShadow: (theme) =>
                                `0 0 0 2px ${theme.palette.background.paper}`,
                        }}
                    />
                )}
            </Box>

            <Box flex={1} minWidth={0}>
                <StyledTypography variant="caption" color="text.secondary">
                    {title}
                </StyledTypography>
                <Box display="flex" alignItems="center" gap={0.5}>
                    <StyledTypography
                        variant="h6"
                        fontWeight={700}
                        lineHeight={1.3}
                    >
                        {pending ? pendingLabel : label}
                    </StyledTypography>
                    {!pending && (
                        <ErrorDataButton errorData={errorData ?? null} />
                    )}
                </Box>
                {!pending && (
                    <StyledTypography
                        variant="body2"
                        color="text.secondary"
                        sx={{ overflowWrap: "anywhere" }}
                    >
                        {online ? facts.join(" · ") : offlineHint}
                    </StyledTypography>
                )}
                {checkedAt && (
                    <ClientDate
                        date={checkedAt}
                        variant="caption"
                        color="text.disabled"
                        format={(d, locale) =>
                            `${url ? `${url} · ` : ""}${t(
                                "pages.admin.aiModels.engine.checked",
                                { time: relativeTime({ date: d, locale }) },
                            )}`
                        }
                    />
                )}
            </Box>

            <StyledTooltip title={t("common.refresh")} placement="top">
                <span>
                    <StyledIconButton onClick={onRefresh} loading={refreshing}>
                        <RefreshIcon />
                    </StyledIconButton>
                </span>
            </StyledTooltip>
        </Box>
    );
}
