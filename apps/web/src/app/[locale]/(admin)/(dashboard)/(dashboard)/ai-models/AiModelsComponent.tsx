"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Box, Grid, LinearProgress } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { AiCapability, AiModelDto } from "@myorg/shared/dto";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { EngineStatus } from "@/components/aiModels/EngineStatus";
import { TrainerStatus } from "@/components/aiModels/TrainerStatus";
import { AiModelDefaults } from "@/components/aiModels/AiModelDefaults";
import { AiModelCard } from "@/components/aiModels/AiModelCard";
import {
    AiModelTab,
    AiModelTabs,
    aiModelTabs,
} from "@/components/aiModels/AiModelTabs";
import { useAiModelRegistry } from "@/hooks/tanstack/useAiModels";
import { aiModelKeys } from "@/lib/tanstack/keys";

const TAB_PARAM = "tab";

/**
 * Порядок на вкладке умения: по умолчанию → включённые и подключённые → включённые →
 * остальные; внутри групп — как в реестре (сортировка устойчивая)
 */
function sortForCapability(models: AiModelDto[], c: AiCapability) {
    const rank = (m: AiModelDto) =>
        m.defaultFor.includes(c)
            ? 0
            : m.enabled && m.connectedFor.includes(c)
              ? 1
              : m.enabled
                ? 2
                : 3;
    return [...models].sort((a, b) => rank(a) - rank(b));
}

function Section({ title, models }: { title?: string; models: AiModelDto[] }) {
    if (models.length === 0) return null;
    return (
        <Box display="flex" flexDirection="column" gap={1.5}>
            {title && (
                <StyledTypography
                    variant="subtitle2"
                    color="text.secondary"
                    fontWeight={700}
                >
                    {title} · {models.length}
                </StyledTypography>
            )}
            <Grid container spacing={1.5} columns={{ xs: 1, md: 2, xl: 3 }}>
                {models.map((m) => (
                    <Grid size={1} key={m.id}>
                        <AiModelCard
                            model={m}
                            configureHref={`${FULL_PATH_ROUTE.admin.aiModels.path}/${m.id}`}
                        />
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

    // Вкладка — в адресе (?tab=TEXT_TO_IMAGE): переживает перезагрузку, ей можно поделиться
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tabs = useMemo(() => aiModelTabs(data?.models ?? []), [data]);
    const fromUrl = searchParams.get(TAB_PARAM) as AiModelTab | null;
    const tab: AiModelTab = fromUrl && tabs.includes(fromUrl) ? fromUrl : "all";
    const setTab = (next: AiModelTab) => {
        const params = new URLSearchParams(searchParams.toString());
        if (next === "all") params.delete(TAB_PARAM);
        else params.set(TAB_PARAM, next);
        const qs = params.toString();
        router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    };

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
                    <Box
                        display="grid"
                        gridTemplateColumns={{ xs: "1fr", md: "1fr 1fr" }}
                        gap={2}
                    >
                        <EngineStatus />
                        <TrainerStatus />
                    </Box>
                    <AiModelTabs
                        models={data.models}
                        value={tab}
                        onChange={setTab}
                    />
                    <AiModelDefaults
                        overview={data}
                        only={tab === "all" ? undefined : tab}
                    />
                    {tab === "all" ? (
                        <>
                            <Section
                                title={t("pages.admin.aiModels.primary")}
                                models={data.models.filter((m) => !m.auxiliary)}
                            />
                            <Section
                                title={t("pages.admin.aiModels.auxiliary")}
                                models={data.models.filter((m) => m.auxiliary)}
                            />
                        </>
                    ) : (
                        <Section
                            models={sortForCapability(
                                data.models.filter((m) =>
                                    m.capabilities.includes(tab),
                                ),
                                tab,
                            )}
                        />
                    )}
                </>
            )}
        </Box>
    );
}
