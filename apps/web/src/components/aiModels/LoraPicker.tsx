"use client";

import { useState } from "react";
import { Box, ListItemText, Slider } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslations } from "next-intl";
import { LoraOptionDto } from "@myorg/shared/dto";
import {
    GENERATE_MAX_LORAS,
    LORA_STRENGTH_MAX,
    LORA_STRENGTH_MIN,
    LoraPick,
} from "@myorg/shared/form";
import { MessageKeyType } from "@myorg/shared/i18n";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { LoraTriggers } from "@/components/aiModels/LoraTriggers";

interface Props {
    /** LoRA, которые подходят выбранной модели (загруженные и обученные) */
    options: LoraOptionDto[] | undefined;
    loading: boolean;
    value: LoraPick[];
    onChange: (value: LoraPick[]) => void;
    /** Ошибка с сервера (ключ перевода) */
    error?: string;
}

const keyOf = (o: { kind: string; id: string }) => `${o.kind}:${o.id}`;

/**
 * Выбор LoRA в генерации / «Дополнить»: можно не выбирать, можно одну или несколько.
 * У каждой — сила (ползунок) и триггер-слова (нажал — скопировалось, ⓘ — что значит).
 * Загруженные и обученные выглядят одинаково; обученные подписаны именем персоны
 */
export function LoraPicker({
    options,
    loading,
    value,
    onChange,
    error,
}: Props) {
    const t = useTranslations();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const byKey = new Map((options ?? []).map((o) => [keyOf(o), o]));
    const chosen = new Set(value.map(keyOf));
    const free = (options ?? []).filter((o) => !chosen.has(keyOf(o)));
    // Модели без LoRA (или ещё нет ни одной) — раздела нет
    if (!loading && (options?.length ?? 0) === 0 && value.length === 0) {
        return null;
    }

    const add = (o: LoraOptionDto) => {
        setAnchor(null);
        onChange([...value, { kind: o.kind, id: o.id, strength: o.strength }]);
    };
    const setStrength = (key: string, strength: number) =>
        onChange(value.map((p) => (keyOf(p) === key ? { ...p, strength } : p)));
    const remove = (key: string) =>
        onChange(value.filter((p) => keyOf(p) !== key));

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            <Box display="flex" alignItems="center" gap={1}>
                <StyledTypography variant="subtitle2" fontWeight={700} flex={1}>
                    {t("pages.admin.personas.photos.loras.title")}
                </StyledTypography>
                {value.length < GENERATE_MAX_LORAS && (
                    <StyledButton
                        size="small"
                        startIcon={<AddIcon />}
                        disabled={loading || free.length === 0}
                        onClick={(e) => setAnchor(e.currentTarget)}
                    >
                        {t("pages.admin.personas.photos.loras.add")}
                    </StyledButton>
                )}
                <StyledMenu
                    anchorEl={anchor}
                    open={!!anchor}
                    onClose={() => setAnchor(null)}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                    transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                    {free.map((o) => (
                        <StyledMenuItem
                            key={keyOf(o)}
                            disabled={!o.available}
                            onClick={() => add(o)}
                            sx={{ maxWidth: 420, whiteSpace: "normal" }}
                        >
                            <ListItemText
                                primary={o.name}
                                secondary={
                                    !o.available && o.reason
                                        ? t(
                                              `pages.admin.personas.photos.loras.reason.${o.reason}`,
                                          )
                                        : o.personaName
                                          ? t(
                                                "pages.admin.personas.photos.loras.trained",
                                                { persona: o.personaName },
                                            )
                                          : (o.note ??
                                            t(
                                                "pages.admin.personas.photos.loras.shared",
                                            ))
                                }
                                slotProps={{
                                    secondary: {
                                        sx: {
                                            display: "-webkit-box",
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: "vertical",
                                            overflow: "hidden",
                                        },
                                    },
                                }}
                            />
                        </StyledMenuItem>
                    ))}
                </StyledMenu>
            </Box>

            {value.length === 0 ? (
                <StyledTypography variant="body2" color="text.secondary">
                    {t("pages.admin.personas.photos.loras.none")}
                </StyledTypography>
            ) : (
                value.map((pick) => {
                    const key = keyOf(pick);
                    const option = byKey.get(key);
                    // Сменили модель — эта LoRA ей не подходит (или стала недоступна)
                    const bad = !option || !option.available;
                    return (
                        <Box
                            key={key}
                            sx={(theme) => ({
                                display: "flex",
                                flexDirection: "column",
                                gap: 0.75,
                                p: 1.25,
                                borderRadius: 2,
                                border: "1px solid",
                                borderColor: bad
                                    ? alpha(theme.palette.warning.main, 0.6)
                                    : "divider",
                            })}
                        >
                            <Box display="flex" alignItems="center" gap={1}>
                                <StyledTypography
                                    variant="body2"
                                    fontWeight={700}
                                    flex={1}
                                    minWidth={0}
                                    noWrap
                                >
                                    {option?.name ??
                                        t(
                                            "pages.admin.personas.photos.loras.unknown",
                                        )}
                                </StyledTypography>
                                {option?.personaName && (
                                    <StyledChip
                                        size="small"
                                        variant="outlined"
                                        label={option.personaName}
                                    />
                                )}
                                <StyledTooltip
                                    title={t(
                                        "pages.admin.personas.photos.loras.remove",
                                    )}
                                    placement="top"
                                >
                                    <span>
                                        <StyledIconButton
                                            size="small"
                                            onClick={() => remove(key)}
                                        >
                                            <CloseIcon fontSize="small" />
                                        </StyledIconButton>
                                    </span>
                                </StyledTooltip>
                            </Box>
                            {bad && (
                                <StyledTypography
                                    variant="caption"
                                    color="warning.main"
                                >
                                    {t(
                                        option?.reason
                                            ? `pages.admin.personas.photos.loras.reason.${option.reason}`
                                            : "pages.admin.personas.photos.loras.notForModel",
                                    )}
                                </StyledTypography>
                            )}
                            <Box display="flex" alignItems="center" gap={1.5}>
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {t(
                                        "pages.admin.personas.photos.loras.strength",
                                    )}
                                </StyledTypography>
                                <Slider
                                    size="small"
                                    min={LORA_STRENGTH_MIN}
                                    max={LORA_STRENGTH_MAX}
                                    step={0.05}
                                    value={pick.strength}
                                    onChange={(_, v) =>
                                        setStrength(key, v as number)
                                    }
                                    sx={{ flex: 1 }}
                                />
                                <StyledTypography
                                    variant="caption"
                                    fontWeight={700}
                                    minWidth={32}
                                    textAlign="right"
                                >
                                    {pick.strength.toFixed(2)}
                                </StyledTypography>
                            </Box>
                            {option && (
                                <LoraTriggers triggers={option.triggers} />
                            )}
                        </Box>
                    );
                })
            )}
            {error && (
                <StyledTypography variant="caption" color="error.main">
                    {t(error as MessageKeyType)}
                </StyledTypography>
            )}
        </Box>
    );
}

/** Можно ли запускать: все выбранные LoRA подходят модели и доступны */
export const lorasReady = (
    value: LoraPick[],
    options: LoraOptionDto[] | undefined,
): boolean => {
    if (value.length === 0) return true;
    const byKey = new Map((options ?? []).map((o) => [keyOf(o), o]));
    return value.every((p) => byKey.get(keyOf(p))?.available);
};
