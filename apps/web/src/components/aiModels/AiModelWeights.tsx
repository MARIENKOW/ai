"use client";

import { Box } from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CloudDownloadOutlinedIcon from "@mui/icons-material/CloudDownloadOutlined";
import CloudOffOutlinedIcon from "@mui/icons-material/CloudOffOutlined";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useTranslations } from "next-intl";
import { AiModelWeightsDto } from "@myorg/shared/dto";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledTypography } from "@/components/ui/StyledTypography";

/** Скачана ли версия весов: да / нет / скачается сама / не проверено */
export function weightsStatus(w: AiModelWeightsDto) {
    if (!w.autoDownload && !w.checkable)
        return { key: "noFiles", icon: undefined, color: "default" } as const;
    if (w.autoDownload)
        return {
            key: "autoDownload",
            icon: <CloudDownloadOutlinedIcon />,
            color: "default",
        } as const;
    if (w.downloaded === true)
        return {
            key: "downloaded",
            icon: <CheckCircleOutlineIcon />,
            color: "success",
        } as const;
    if (w.downloaded === false)
        return {
            key: "notDownloaded",
            icon: <CloudOffOutlinedIcon />,
            color: "default",
        } as const;
    return {
        key: "unknown",
        icon: <HelpOutlineIcon />,
        color: "default",
    } as const;
}

/**
 * Версии весов модели (GGUF / INT8 / BF16…): какие скачаны в ComfyUI.
 * current — какая используется сейчас (подсвечена); у неподключённой модели — нет
 */
export function AiModelWeights({
    weights,
    current,
}: {
    weights: AiModelWeightsDto[];
    current?: string;
}) {
    const t = useTranslations();
    return (
        <Box display="flex" flexDirection="column" gap={0.75}>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                fontWeight={600}
            >
                {t("pages.admin.aiModels.weights.title")}
            </StyledTypography>
            <Box display="flex" flexWrap="wrap" gap={0.75}>
                {weights.map((w) => {
                    const s = weightsStatus(w);
                    const isCurrent = w.id === current;
                    return (
                        <StyledTooltip
                            key={w.id}
                            placement="top"
                            title={
                                <Box
                                    display="flex"
                                    flexDirection="column"
                                    gap={0.5}
                                >
                                    <b>{w.label}</b>
                                    {isCurrent && (
                                        <span>
                                            {t(
                                                "pages.admin.aiModels.weights.current",
                                            )}
                                        </span>
                                    )}
                                    <span>
                                        {t(
                                            `pages.admin.aiModels.weights.${s.key}`,
                                        )}
                                    </span>
                                    {w.description && (
                                        <span>{w.description}</span>
                                    )}
                                </Box>
                            }
                        >
                            <StyledChip
                                size="small"
                                icon={s.icon}
                                label={w.label}
                                color={isCurrent ? "primary" : s.color}
                                variant={isCurrent ? "filled" : "outlined"}
                            />
                        </StyledTooltip>
                    );
                })}
            </Box>
        </Box>
    );
}
