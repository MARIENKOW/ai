"use client";

import { forwardRef } from "react";
import { Box, Checkbox, LinearProgress } from "@mui/material";
import { alpha, keyframes } from "@mui/material/styles";
import NotesIcon from "@mui/icons-material/Notes";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { useTranslations } from "next-intl";
import { DatasetImageDto } from "@myorg/shared/dto";
import { StyledTooltip } from "@/components/ui/StyledTooltip";

const appear = keyframes`
    from { opacity: 0; transform: scale(0.96); filter: blur(6px); }
    to { opacity: 1; transform: none; filter: none; }
`;

interface Props extends React.HTMLAttributes<HTMLDivElement> {
    image: DatasetImageDto;
    selected: boolean;
    selectionMode: boolean;
    dragging?: boolean;
    /** Сейчас подписывается («Подписать фото») */
    describing?: boolean;
    onToggle: () => void;
    onOpen: () => void;
}

/** Плитка фото: клик — просмотр, галочка — выбор, перетаскивание — порядок */
export const DatasetImageTile = forwardRef<HTMLDivElement, Props>(
    function DatasetImageTile(
        {
            image,
            selected,
            selectionMode,
            dragging,
            describing,
            onToggle,
            onOpen,
            style,
            ...dragProps
        },
        ref,
    ) {
        const t = useTranslations();
        const src = (image.train ?? image.original).url;
        const hasCaption = image.caption.trim().length > 0;
        // Сделано нейросетью: по тексту (✨) или «Дополнить» по фото (волшебная палочка)
        const ai = image.source !== "UPLOAD";
        const augmented = image.source === "AUGMENTED";
        const aiLabel = t(
            augmented
                ? "pages.admin.personas.photos.augment.augmented"
                : "pages.admin.personas.photos.generate.generated",
        );

        return (
            <Box
                ref={ref}
                style={style}
                {...dragProps}
                onClick={() => (selectionMode ? onToggle() : onOpen())}
                sx={(theme) => ({
                    position: "relative",
                    aspectRatio: "1 / 1",
                    // Сгенерированное фото плавно проявляется на месте заготовки
                    ...(ai && {
                        animation: `${appear} 0.5s ease-out`,
                    }),
                    borderRadius: 2,
                    overflow: "hidden",
                    cursor: dragging ? "grabbing" : "pointer",
                    touchAction: "manipulation",
                    bgcolor: "action.hover",
                    outline: selected
                        ? `3px solid ${theme.palette.primary.main}`
                        : "none",
                    outlineOffset: -3,
                    boxShadow: dragging ? 8 : 0,
                    zIndex: dragging ? 2 : "auto",
                    opacity: dragging ? 0.9 : 1,
                    transition: "box-shadow 0.2s",
                    "&:hover .tile-overlay, &:focus-within .tile-overlay": {
                        opacity: 1,
                    },
                    "&:hover img": {
                        transform: dragging ? "none" : "scale(1.03)",
                    },
                })}
            >
                <Box
                    component="img"
                    src={src}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                        transition: "transform 0.25s",
                        userSelect: "none",
                    }}
                />

                {/* Затемнение сверху, чтобы галочка читалась на светлом фото */}
                <Box
                    className="tile-overlay"
                    sx={{
                        position: "absolute",
                        inset: 0,
                        background:
                            "linear-gradient(to bottom, rgba(0,0,0,0.35), transparent 35%, transparent 70%, rgba(0,0,0,0.35))",
                        opacity: selected || selectionMode ? 1 : 0,
                        transition: "opacity 0.15s",
                        pointerEvents: "none",
                    }}
                />

                <Checkbox
                    className="tile-overlay"
                    checked={selected}
                    size="small"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggle();
                    }}
                    inputProps={{
                        "aria-label": t(
                            "pages.admin.personas.photos.selection.select",
                        ),
                    }}
                    sx={{
                        position: "absolute",
                        top: 2,
                        left: 2,
                        p: 0.5,
                        color: "#fff",
                        opacity: selected || selectionMode ? 1 : 0,
                        transition: "opacity 0.15s",
                        "&.Mui-checked": { color: "#fff" },
                        "& svg": {
                            filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.5))",
                        },
                    }}
                />

                {/* Подписывается сейчас («Подписать фото») — полоска внизу плитки */}
                {describing && (
                    <StyledTooltip
                        title={t(
                            "pages.admin.personas.photos.captionRun.describing",
                        )}
                    >
                        <LinearProgress
                            color="secondary"
                            sx={{
                                position: "absolute",
                                left: 0,
                                right: 0,
                                bottom: 0,
                                height: 4,
                            }}
                        />
                    </StyledTooltip>
                )}

                {/* ✨ — сгенерировано по тексту, палочка — «Дополнено» по фото */}
                {ai && (
                    <StyledTooltip
                        title={
                            image.generation?.prompt
                                ? `${aiLabel}: ${image.generation.prompt}`
                                : aiLabel
                        }
                        placement="top"
                    >
                        <Box
                            sx={(theme) => ({
                                position: "absolute",
                                top: 6,
                                right: 6,
                                width: 24,
                                height: 24,
                                borderRadius: "50%",
                                display: "grid",
                                placeItems: "center",
                                color: "#fff",
                                background: `linear-gradient(135deg, ${theme.palette.secondary.main}, ${theme.palette.primary.main})`,
                                boxShadow: `0 0 0 2px ${alpha("#fff", 0.6)}, 0 2px 6px rgba(0,0,0,0.35)`,
                                "& svg": { fontSize: 14 },
                            })}
                        >
                            {augmented ? (
                                <AutoFixHighIcon />
                            ) : (
                                <AutoAwesomeIcon />
                            )}
                        </Box>
                    </StyledTooltip>
                )}

                <StyledTooltip
                    title={
                        hasCaption
                            ? image.caption
                            : t("pages.admin.personas.photos.caption.none")
                    }
                    placement="top"
                >
                    <Box
                        sx={(theme) => ({
                            position: "absolute",
                            bottom: 6,
                            left: 6,
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            color: "#fff",
                            bgcolor: hasCaption
                                ? alpha(theme.palette.success.main, 0.9)
                                : "rgba(0,0,0,0.45)",
                            "& svg": { fontSize: 14 },
                        })}
                    >
                        <NotesIcon />
                    </Box>
                </StyledTooltip>
            </Box>
        );
    },
);
