"use client";

import { Box, CircularProgress } from "@mui/material";
import { alpha, keyframes } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import { useTranslations } from "next-intl";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";

const shimmer = keyframes`
    0% { background-position: -150% 0; }
    100% { background-position: 250% 0; }
`;

const pulse = keyframes`
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
`;

export type PendingTileState = "queued" | "running" | "saving";

interface Props {
    state: PendingTileState;
    /** 0..1 */
    progress: number;
    step?: number | null;
    steps?: number | null;
    /** Крестик: убрать этот элемент (нет — без крестика) */
    onRemove?: () => void;
    removing?: boolean;
    /** Доп. строка внизу (на этапе 3 — сходство лица у «Дополнить») */
    footer?: React.ReactNode;
    /** Движок не отвечает — жёлтая плитка «жду ComfyUI…» */
    waiting?: boolean;
    /** Клик по плитке — открыть в просмотре (заглушка с прогрессом и настройками запуска) */
    onOpen?: () => void;
    /** Пропорции «ширина / высота» (в просмотре — как у будущего фото); по умолчанию квадрат */
    aspectRatio?: number;
}

/**
 * Плитка-заготовка в сетке набора: переливающийся шиммер, кольцо прогресса у идущей,
 * «в очереди» у ожидающих, ✕ — убрать. Общая для «Сгенерировать» и «Дополнить».
 */
export function PendingTile({
    state,
    progress,
    step,
    steps,
    onRemove,
    removing,
    footer,
    waiting,
    onOpen,
    aspectRatio = 1,
}: Props) {
    const t = useTranslations();
    const running = state === "running";
    const percent = Math.round(progress * 100);

    return (
        <Box
            role={onOpen ? "button" : undefined}
            tabIndex={onOpen ? 0 : undefined}
            onClick={onOpen}
            onKeyDown={(e) => {
                // Только сама плитка: Enter на крестике его и нажимает
                if (onOpen && e.key === "Enter" && e.target === e.currentTarget)
                    onOpen();
            }}
            sx={(theme) => ({
                position: "relative",
                aspectRatio: String(aspectRatio),
                cursor: onOpen ? "pointer" : "default",
                borderRadius: 2,
                overflow: "hidden",
                border: "1px solid",
                borderColor: running
                    ? alpha(theme.palette.primary.main, 0.6)
                    : "divider",
                bgcolor: alpha(theme.palette.primary.main, 0.05),
                backgroundImage: `linear-gradient(100deg, transparent 20%, ${alpha(
                    theme.palette.primary.main,
                    running ? 0.22 : 0.12,
                )} 50%, transparent 80%)`,
                backgroundSize: "200% 100%",
                animation: `${shimmer} ${running ? 1.4 : 2.4}s linear infinite`,
                display: "grid",
                placeItems: "center",
                transition: "border-color 0.3s",
                "&:hover .pending-remove": { opacity: 1 },
                ...(onOpen && {
                    "&:hover": {
                        borderColor: alpha(theme.palette.primary.main, 0.6),
                    },
                }),
            })}
        >
            <Box
                display="flex"
                flexDirection="column"
                alignItems="center"
                gap={0.75}
                px={1}
                textAlign="center"
            >
                {waiting ? (
                    <HourglassEmptyIcon
                        sx={{
                            fontSize: 30,
                            color: "warning.main",
                            animation: `${pulse} 1.2s ease-in-out infinite`,
                        }}
                    />
                ) : running ? (
                    <Box position="relative" display="inline-flex">
                        <CircularProgress
                            variant="determinate"
                            value={100}
                            size={52}
                            thickness={3.5}
                            sx={(theme) => ({
                                color: alpha(theme.palette.primary.main, 0.15),
                                position: "absolute",
                            })}
                        />
                        <CircularProgress
                            variant={
                                percent > 0 ? "determinate" : "indeterminate"
                            }
                            value={percent}
                            size={52}
                            thickness={3.5}
                        />
                        <Box
                            sx={{
                                position: "absolute",
                                inset: 0,
                                display: "grid",
                                placeItems: "center",
                            }}
                        >
                            <StyledTypography
                                variant="caption"
                                fontWeight={800}
                                color="primary.main"
                            >
                                {percent}%
                            </StyledTypography>
                        </Box>
                    </Box>
                ) : state === "saving" ? (
                    <AutoAwesomeIcon
                        color="primary"
                        sx={{
                            fontSize: 32,
                            animation: `${pulse} 1s ease-in-out infinite`,
                        }}
                    />
                ) : (
                    <HourglassEmptyIcon
                        sx={{
                            fontSize: 28,
                            color: "text.disabled",
                            animation: `${pulse} 2s ease-in-out infinite`,
                        }}
                    />
                )}
                <StyledTypography
                    variant="caption"
                    color={running ? "text.primary" : "text.secondary"}
                    fontWeight={running ? 700 : 500}
                    lineHeight={1.2}
                >
                    {waiting
                        ? t(
                              "pages.admin.personas.photos.generate.trigger.waiting",
                          )
                        : running
                          ? step && steps
                              ? t(
                                    "pages.admin.personas.photos.generate.tile.step",
                                    {
                                        step,
                                        steps,
                                    },
                                )
                              : t(
                                    "pages.admin.personas.photos.generate.tile.starting",
                                )
                          : state === "saving"
                            ? t(
                                  "pages.admin.personas.photos.generate.tile.saving",
                              )
                            : t(
                                  "pages.admin.personas.photos.generate.tile.queued",
                              )}
                </StyledTypography>
                {footer}
            </Box>

            {onRemove && state !== "saving" && (
                <StyledTooltip
                    title={t(
                        "pages.admin.personas.photos.generate.tile.remove",
                    )}
                    placement="top"
                >
                    <StyledIconButton
                        className="pending-remove"
                        size="small"
                        aria-label={t(
                            "pages.admin.personas.photos.generate.tile.remove",
                        )}
                        onClick={(e) => {
                            // Крестик не открывает шторку
                            e.stopPropagation();
                            onRemove();
                        }}
                        disabled={removing}
                        sx={{
                            position: "absolute",
                            top: 4,
                            right: 4,
                            p: 0.25,
                            bgcolor: "background.paper",
                            boxShadow: 1,
                            opacity: { xs: 1, md: 0.7 },
                            transition: "opacity 0.15s",
                            "&:hover": {
                                bgcolor: "background.paper",
                                opacity: 1,
                            },
                        }}
                    >
                        <CloseIcon sx={{ fontSize: 16 }} />
                    </StyledIconButton>
                </StyledTooltip>
            )}
        </Box>
    );
}
