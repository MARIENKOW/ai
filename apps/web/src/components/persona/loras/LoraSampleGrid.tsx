"use client";

import { useState } from "react";
import { Box, ButtonBase, DialogContent } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { useTranslations } from "next-intl";
import { LoraSampleDto, LoraDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDialog } from "@/components/ui/StyledDialog";

interface Props {
    lora: LoraDto;
    /** Шаг, который сейчас идёт в генерацию (выбранный или последний) */
    activeStep: number | null;
    /** Выбрать шаг чекпоинтом (только если на этом шаге есть чекпоинт) */
    onPick: (step: number) => void;
    disabled: boolean;
}

/**
 * Сетка тестовых фото «шаг × промпт»: строки — проверочные промпты, столбцы — шаги.
 * Заголовок столбца — выбрать этот шаг — он станет LoRA; фото — открыть крупно.
 */
export function LoraSampleGrid({ lora, activeStep, onPick, disabled }: Props) {
    const t = useTranslations();
    const [preview, setPreview] = useState<LoraSampleDto | null>(null);

    const steps = [...new Set(lora.samples.map((s) => s.step))].sort(
        (a, b) => a - b,
    );
    const checkpointSteps = new Set(lora.checkpoints.map((c) => c.step));
    const at = (step: number, prompt: number) =>
        lora.samples.find((s) => s.step === step && s.promptIndex === prompt);
    const prompts = lora.samplePrompts.length
        ? lora.samplePrompts
        : [...new Set(lora.samples.map((s) => s.promptIndex))].map(String);

    if (steps.length === 0) {
        return (
            <StyledTypography variant="body2" color="text.secondary">
                {t("pages.admin.personas.lorasTab.card.noSamples")}
            </StyledTypography>
        );
    }

    return (
        <>
            <Box sx={{ overflowX: "auto", pb: 1 }}>
                <Box
                    display="grid"
                    gridTemplateColumns={`repeat(${steps.length}, minmax(112px, 150px))`}
                    gap={1}
                    width="max-content"
                >
                    {/* Шаги — выбор чекпоинта */}
                    {steps.map((step) => {
                        const pickable = checkpointSteps.has(step);
                        const active = step === activeStep;
                        return (
                            <StyledTooltip
                                key={step}
                                placement="top"
                                title={t(
                                    pickable
                                        ? "pages.admin.personas.lorasTab.card.pickStep"
                                        : "pages.admin.personas.lorasTab.card.noFileForStep",
                                    { step },
                                )}
                            >
                                <ButtonBase
                                    disabled={!pickable || disabled || active}
                                    onClick={() => onPick(step)}
                                    sx={(theme) => ({
                                        py: 0.5,
                                        px: 1,
                                        gap: 0.5,
                                        borderRadius: 1.5,
                                        typography: "caption",
                                        fontWeight: 700,
                                        border: "1px solid",
                                        borderColor: active
                                            ? "primary.main"
                                            : "divider",
                                        color: active
                                            ? "primary.main"
                                            : pickable
                                              ? "text.primary"
                                              : "text.disabled",
                                        bgcolor: active
                                            ? alpha(
                                                  theme.palette.primary.main,
                                                  0.1,
                                              )
                                            : "transparent",
                                    })}
                                >
                                    {active && (
                                        <CheckCircleIcon
                                            sx={{ fontSize: 14 }}
                                        />
                                    )}
                                    {t(
                                        "pages.admin.personas.lorasTab.card.stepColumn",
                                        { step },
                                    )}
                                </ButtonBase>
                            </StyledTooltip>
                        );
                    })}

                    {/* Фото: по строке на промпт */}
                    {prompts.map((prompt, p) =>
                        steps.map((step) => {
                            const sample = at(step, p);
                            return (
                                <Box
                                    key={`${p}-${step}`}
                                    sx={(theme) => ({
                                        aspectRatio: "3 / 4",
                                        borderRadius: 1.5,
                                        overflow: "hidden",
                                        bgcolor: "action.hover",
                                        outline:
                                            step === activeStep
                                                ? `2px solid ${alpha(theme.palette.primary.main, 0.6)}`
                                                : "none",
                                    })}
                                >
                                    {sample && (
                                        <StyledTooltip
                                            title={prompt}
                                            placement="top"
                                        >
                                            <ButtonBase
                                                onClick={() =>
                                                    setPreview(sample)
                                                }
                                                sx={{
                                                    width: "100%",
                                                    height: "100%",
                                                }}
                                            >
                                                <Box
                                                    component="img"
                                                    src={sample.image.url}
                                                    alt={prompt}
                                                    loading="lazy"
                                                    sx={{
                                                        width: "100%",
                                                        height: "100%",
                                                        objectFit: "cover",
                                                    }}
                                                />
                                            </ButtonBase>
                                        </StyledTooltip>
                                    )}
                                </Box>
                            );
                        }),
                    )}
                </Box>
            </Box>

            <StyledDialog
                open={!!preview}
                onClose={() => setPreview(null)}
                maxWidth="md"
            >
                {preview && (
                    <DialogContent sx={{ p: 1.5 }}>
                        <Box
                            component="img"
                            src={preview.image.url}
                            alt=""
                            sx={{
                                display: "block",
                                maxWidth: "100%",
                                maxHeight: "80vh",
                                borderRadius: 2,
                                mx: "auto",
                            }}
                        />
                        <StyledTypography
                            variant="body2"
                            color="text.secondary"
                            mt={1}
                        >
                            {t(
                                "pages.admin.personas.lorasTab.card.stepColumn",
                                { step: preview.step },
                            )}{" "}
                            · {prompts[preview.promptIndex] ?? ""}
                        </StyledTypography>
                    </DialogContent>
                )}
            </StyledDialog>
        </>
    );
}
