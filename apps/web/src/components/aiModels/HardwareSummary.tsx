"use client";

import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import LaptopMacIcon from "@mui/icons-material/LaptopMac";
import DeveloperBoardIcon from "@mui/icons-material/DeveloperBoard";
import { useTranslations } from "next-intl";
import { AiModelHardwareStatus, AiModelsOverviewDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { STATUS_COLOR } from "@/components/aiModels/AiModelStatusChip";

/** Сводка «Это железо»: профиль и сколько моделей в каждом статусе */
export function HardwareSummary({
    overview,
}: {
    overview: AiModelsOverviewDto;
}) {
    const t = useTranslations();
    const isMac = overview.profile === "mac";

    const counts = overview.models.reduce(
        (acc, m) => ({ ...acc, [m.status]: acc[m.status] + 1 }),
        { ok: 0, experimental: 0, unsupported: 0 } as Record<
            AiModelHardwareStatus,
            number
        >,
    );

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 2,
                p: 2,
                borderRadius: 3,
                border: "1px solid",
                borderColor: isMac
                    ? alpha(theme.palette.warning.main, 0.4)
                    : alpha(theme.palette.success.main, 0.4),
                bgcolor: isMac
                    ? alpha(theme.palette.warning.main, 0.06)
                    : alpha(theme.palette.success.main, 0.06),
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
                    color: isMac ? "warning.main" : "success.main",
                    bgcolor: isMac
                        ? alpha(theme.palette.warning.main, 0.12)
                        : alpha(theme.palette.success.main, 0.12),
                })}
            >
                {isMac ? <LaptopMacIcon /> : <DeveloperBoardIcon />}
            </Box>

            <Box flex={1} minWidth={0}>
                <StyledTypography variant="caption" color="text.secondary">
                    {t("pages.admin.aiModels.hardware.title")}
                </StyledTypography>
                <StyledTypography
                    variant="h6"
                    fontWeight={700}
                    lineHeight={1.3}
                >
                    {t(`pages.admin.aiModels.hardware.${overview.profile}`)}
                </StyledTypography>
                <StyledTypography variant="body2" color="text.secondary">
                    {t(
                        isMac
                            ? "pages.admin.aiModels.hardware.macHint"
                            : "pages.admin.aiModels.hardware.nvidiaHint",
                    )}
                </StyledTypography>
            </Box>

            <Box display="flex" gap={2} flexShrink={0}>
                {(Object.keys(counts) as AiModelHardwareStatus[]).map((s) => (
                    <Box key={s} textAlign="center" minWidth={56}>
                        <StyledTypography
                            variant="h6"
                            fontWeight={700}
                            color={`${STATUS_COLOR[s]}.main`}
                            lineHeight={1.2}
                        >
                            {counts[s]}
                        </StyledTypography>
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                        >
                            {t(`pages.admin.aiModels.status.${s}`)}
                        </StyledTypography>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}
