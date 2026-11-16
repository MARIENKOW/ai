"use client";

import { Box, Grid, LinearProgress } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { AiModelDto } from "@myorg/shared/dto";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { HardwareSummary } from "@/components/aiModels/HardwareSummary";
import { EngineStatus } from "@/components/aiModels/EngineStatus";
import { AiModelDefaults } from "@/components/aiModels/AiModelDefaults";
import { AiModelCard } from "@/components/aiModels/AiModelCard";
import { useAiModelRegistry } from "@/hooks/tanstack/useAiModels";
import { aiModelKeys } from "@/lib/tanstack/keys";

function Section({ title, models }: { title: string; models: AiModelDto[] }) {
    if (models.length === 0) return null;
    return (
        <Box display="flex" flexDirection="column" gap={1.5}>
            <StyledTypography
                variant="subtitle2"
                color="text.secondary"
                fontWeight={700}
            >
                {title} · {models.length}
            </StyledTypography>
            <Grid container spacing={1.5} columns={{ xs: 1, md: 2, xl: 3 }}>
                {models.map((m) => (
                    <Grid size={1} key={m.id}>
                        <AiModelCard model={m} />
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
}

export default function AiModelsComponent() {
    const t = useTranslations();
    const queryClient = useQueryClient();
    const { data, isFetching, isPending, error, refetch } =
        useAiModelRegistry();

    return (
        <Box
            display="flex"
            flexDirection="column"
            flex={1}
            gap={2}
            position="relative"
        >
            <Box>
                <Box display="flex" alignItems="center" gap={1}>
                    <StyledTypography variant="h5" fontWeight={700}>
                        {t("pages.admin.aiModels.name")}
                    </StyledTypography>
                    <StyledTooltip title={t("common.refresh")} placement="top">
                        <span>
                            <StyledIconButton
                                onClick={() => refetch()}
                                loading={isFetching}
                            >
                                <RefreshIcon />
                            </StyledIconButton>
                        </span>
                    </StyledTooltip>
                </Box>
                <StyledTypography variant="body2" color="text.secondary">
                    {t("pages.admin.aiModels.subtitle")}
                </StyledTypography>
            </Box>

            {isFetching && !isPending && (
                <LinearProgress
                    sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                    }}
                />
            )}

            {error && !data ? (
                <ErrorHandlerElement
                    error={error}
                    reset={() =>
                        queryClient.invalidateQueries({
                            queryKey: aiModelKeys.all,
                        })
                    }
                />
            ) : !data ? (
                <LoadingElement />
            ) : (
                <>
                    <HardwareSummary overview={data} />
                    <EngineStatus />
                    <AiModelDefaults overview={data} />
                    <Section
                        title={t("pages.admin.aiModels.primary")}
                        models={data.models.filter((m) => !m.auxiliary)}
                    />
                    <Section
                        title={t("pages.admin.aiModels.auxiliary")}
                        models={data.models.filter((m) => m.auxiliary)}
                    />
                </>
            )}
        </Box>
    );
}
