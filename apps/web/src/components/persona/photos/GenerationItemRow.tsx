"use client";

import { Box, CircularProgress, LinearProgress, useTheme } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import BlockIcon from "@mui/icons-material/Block";
import ErrorIcon from "@mui/icons-material/Error";
import CancelIcon from "@mui/icons-material/Cancel";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useTranslations } from "next-intl";
import { StyledPaper } from "@/components/ui/StyledPaper";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import {
    GenerationItem,
    GenerationItemState,
} from "@/components/persona/photos/useDatasetGenerations";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";
import { itemErrorText } from "@/components/task/taskText";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";

type Tone = "default" | "info" | "success" | "error" | "warning";

/**
 * Строка фото в шторке «Генерация» — по образцу строки очереди загрузки (UploadItemRow):
 * миниатюра/иконка, «Фото N», статус, полоска прогресса, ✕ у ещё не готовых.
 */
export function GenerationItemRow({
    item,
    cancelledTask,
    removing,
    onRemove,
    onOpen,
}: {
    item: GenerationItem;
    /** Задачу отменили — недоделанные не «ошибка», а «отменено» */
    cancelledTask: boolean;
    removing: boolean;
    onRemove?: () => void;
    /** Открыть фото в просмотре (готовое — само фото, идущее — заглушка с прогрессом) */
    onOpen?: () => void;
}) {
    const theme = useTheme();
    const vars = theme.vars!;
    const t = useTranslations();
    const percent = Math.round(item.progress * 100);
    const missedAsCancel = item.state === "missed" && cancelledTask;
    // Сырая ошибка (стек сервера) — только SUPERADMIN, как у задач
    const { admin } = useAdminAuth();
    const errorText = item.error
        ? itemErrorText(t as never, item.error.error)
        : null;

    const cfg: Record<
        GenerationItemState,
        { tone: Tone; icon: React.ReactNode; label: string }
    > = {
        queued: {
            tone: "default",
            icon: <HourglassTopIcon sx={{ fontSize: 14 }} />,
            label: t("pages.admin.personas.photos.generate.tile.queued"),
        },
        running: {
            tone: item.waiting ? "warning" : "info",
            icon: (
                <CircularProgress
                    size={10}
                    color={item.waiting ? "warning" : "info"}
                />
            ),
            label: item.waiting
                ? t("pages.admin.personas.photos.generate.trigger.waiting")
                : item.step && item.steps
                  ? `${t("pages.admin.personas.photos.generate.tile.step", {
                        step: item.step,
                        steps: item.steps,
                    })} · ${percent}%`
                  : t("pages.admin.personas.photos.generate.tile.starting"),
        },
        saving: {
            tone: "info",
            icon: <CircularProgress size={10} color="info" />,
            label: t("pages.admin.personas.photos.generate.tile.saving"),
        },
        done: {
            tone: "success",
            icon: <CheckCircleIcon sx={{ fontSize: 14 }} />,
            label: t("uploader.statusDone"),
        },
        skipped: {
            tone: "default",
            icon: <BlockIcon sx={{ fontSize: 14 }} />,
            label: t("pages.admin.personas.photos.generate.queue.skipped"),
        },
        failed: {
            tone: "error",
            icon: <ErrorIcon sx={{ fontSize: 14 }} />,
            label: t("pages.admin.personas.photos.generate.tile.failed"),
        },
        missed: missedAsCancel
            ? {
                  tone: "default",
                  icon: <BlockIcon sx={{ fontSize: 14 }} />,
                  label: t("uploader.statusCancelled"),
              }
            : {
                  tone: "error",
                  icon: <ErrorIcon sx={{ fontSize: 14 }} />,
                  label: t("pages.admin.personas.photos.generate.queue.missed"),
              },
    };
    const { tone, icon, label } = cfg[item.state];
    const channel =
        tone === "default"
            ? vars.palette.text.secondaryChannel
            : vars.palette[tone].mainChannel;
    const color =
        tone === "default"
            ? theme.palette.text.disabled
            : theme.palette[tone].main;
    const faded = item.state === "skipped" || missedAsCancel;
    const thumb = item.image
        ? (item.image.train ?? item.image.original).url
        : null;

    return (
        <StyledPaper
            variant="outlined"
            sx={{
                p: 1.25,
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                borderColor: `rgba(${channel} / 0.25)`,
                bgcolor: `rgba(${channel} / 0.04)`,
                opacity: faded ? 0.55 : 1,
                transition:
                    "border-color 0.25s, background-color 0.25s, opacity 0.25s",
                animation: "slideIn 0.25s ease",
                "@keyframes slideIn": {
                    from: { opacity: 0, transform: "translateY(-6px)" },
                    to: { opacity: 1, transform: "translateY(0)" },
                },
            }}
        >
            <Box
                onClick={onOpen}
                sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 1,
                    flexShrink: 0,
                    overflow: "hidden",
                    bgcolor: `rgba(${channel} / 0.1)`,
                    display: "grid",
                    placeItems: "center",
                    cursor: onOpen ? "pointer" : "default",
                }}
            >
                {thumb ? (
                    <Box
                        component="img"
                        src={thumb}
                        alt=""
                        sx={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                        }}
                    />
                ) : (
                    <AutoAwesomeIcon sx={{ fontSize: 17, color }} />
                )}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                    mb={0.5}
                >
                    <StyledTypography variant="caption" fontWeight={500} noWrap>
                        {t("pages.admin.personas.photos.generate.queue.photo", {
                            n: item.index + 1,
                        })}
                    </StyledTypography>
                    <StyledChip
                        size="small"
                        color={tone}
                        icon={<div>{icon}</div>}
                        label={label}
                        sx={{
                            height: 20,
                            fontSize: 10,
                            fontWeight: 600,
                            "& .MuiChip-icon": { fontSize: 12, ml: "4px" },
                            "& .MuiChip-label": { px: "6px" },
                        }}
                    />
                </Box>
                <LinearProgress
                    variant={
                        item.state === "running" && percent === 0
                            ? "indeterminate"
                            : "determinate"
                    }
                    value={
                        item.state === "done" ||
                        item.state === "missed" ||
                        item.state === "failed"
                            ? 100
                            : percent
                    }
                    color={tone === "default" ? "inherit" : tone}
                    sx={{
                        height: 3,
                        borderRadius: 99,
                        bgcolor: `rgba(${channel} / 0.1)`,
                        "& .MuiLinearProgress-bar": {
                            borderRadius: 99,
                            boxShadow:
                                item.state === "running"
                                    ? `0 0 6px rgba(${channel} / 0.5)`
                                    : "none",
                        },
                    }}
                />
                {/* Причина ошибки этого фото (остальные делались дальше) */}
                {errorText && (
                    <Box display="flex" alignItems="center" gap={0.5}>
                        <StyledTypography
                            variant="caption"
                            color="error.main"
                            lineHeight={1.3}
                            flex={1}
                            minWidth={0}
                        >
                            {errorText}
                        </StyledTypography>
                        {admin?.role === "SUPERADMIN" && (
                            <ErrorDataButton
                                errorData={item.error?.errorData ?? null}
                            />
                        )}
                    </Box>
                )}
            </Box>

            {onRemove &&
                (item.state === "queued" || item.state === "running") && (
                    <StyledTooltip
                        title={t(
                            "pages.admin.personas.photos.generate.tile.remove",
                        )}
                        placement="left"
                    >
                        <span>
                            <StyledIconButton
                                size="small"
                                onClick={onRemove}
                                disabled={removing}
                                sx={{
                                    flexShrink: 0,
                                    color: "text.secondary",
                                    "&:hover": { color: "error.main" },
                                    transition: "color 0.2s",
                                }}
                            >
                                <CancelIcon sx={{ fontSize: 16 }} />
                            </StyledIconButton>
                        </span>
                    </StyledTooltip>
                )}
        </StyledPaper>
    );
}
