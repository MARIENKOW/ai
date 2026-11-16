"use client";

import { Box, LinearProgress } from "@mui/material";
import { useTranslations } from "next-intl";
import { StyledTypography } from "@/components/ui/StyledTypography";

/** Рекомендуемый размер набора для LoRA */
const MIN_OK = 15;
const MIN_GOOD = 25;
const MAX_GOOD = 40;

function level(count: number) {
    if (count < MIN_OK) return { key: "few", color: "error" } as const;
    if (count < MIN_GOOD) return { key: "ok", color: "warning" } as const;
    if (count <= MAX_GOOD) return { key: "good", color: "success" } as const;
    return { key: "many", color: "info" } as const;
}

/** «18 из 25–40» + цветная полоса и подсказка */
export function DatasetProgress({ count }: { count: number }) {
    const t = useTranslations();
    const { key, color } = level(count);

    return (
        <Box display="flex" flexDirection="column" gap={0.75} minWidth={0}>
            <Box
                display="flex"
                alignItems="baseline"
                justifyContent="space-between"
                gap={1}
            >
                <StyledTypography variant="subtitle2" fontWeight={700}>
                    {t("pages.admin.personas.photos.progress.label", { count })}
                </StyledTypography>
                <StyledTypography
                    variant="caption"
                    color={`${color}.main`}
                    fontWeight={600}
                    noWrap
                >
                    {t(`pages.admin.personas.photos.progress.${key}`)}
                </StyledTypography>
            </Box>
            <LinearProgress
                variant="determinate"
                color={color}
                value={Math.min((count / MAX_GOOD) * 100, 100)}
                sx={{ height: 6, borderRadius: 3 }}
            />
        </Box>
    );
}
