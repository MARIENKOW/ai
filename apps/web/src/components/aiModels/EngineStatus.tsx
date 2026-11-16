"use client";

import { Box, CircularProgress } from "@mui/material";
import { alpha } from "@mui/material/styles";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useTranslations } from "next-intl";
import { relativeTime } from "@myorg/shared/utils";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { ClientDate } from "@/components/common/ClientDate";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";
import { useAiEngineStatus } from "@/hooks/tanstack/useAiModels";

/** Движок генерации: подключён ли ComfyUI, версия, устройство, память, очередь */
export function EngineStatus() {
    const t = useTranslations();
    const { data, isPending, isFetching, refetch } = useAiEngineStatus();

    const online = data?.online ?? false;
    const color = isPending ? "info" : online ? "success" : "error";

    const facts = data?.online
        ? [
              data.version &&
                  t("pages.admin.aiModels.engine.version", {
                      version: data.version,
                  }),
              data.device &&
                  t("pages.admin.aiModels.engine.device", {
                      device: data.device.toUpperCase(),
                  }),
              data.vramTotalGb !== null &&
                  data.vramFreeGb !== null &&
                  t("pages.admin.aiModels.engine.memory", {
                      free: data.vramFreeGb,
                      total: data.vramTotalGb,
                  }),
              t("pages.admin.aiModels.engine.queue", {
                  running: data.queueRunning,
                  pending: data.queuePending,
              }),
          ].filter(Boolean)
        : [];

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                alignItems: "center",
                gap: 2,
                p: 2,
                borderRadius: 3,
                border: "1px solid",
                borderColor: alpha(theme.palette[color].main, 0.4),
                bgcolor: alpha(theme.palette[color].main, 0.06),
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
                    position: "relative",
                    color: `${color}.main`,
                    bgcolor: alpha(theme.palette[color].main, 0.12),
                })}
            >
                {isPending ? (
                    <CircularProgress size={22} color="info" />
                ) : (
                    <HubOutlinedIcon />
                )}
                {!isPending && (
                    <Box
                        sx={{
                            position: "absolute",
                            top: 6,
                            right: 6,
                            width: 9,
                            height: 9,
                            borderRadius: "50%",
                            bgcolor: `${color}.main`,
                            boxShadow: (theme) =>
                                `0 0 0 2px ${theme.palette.background.paper}`,
                        }}
                    />
                )}
            </Box>

            <Box flex={1} minWidth={0}>
                <StyledTypography variant="caption" color="text.secondary">
                    {t("pages.admin.aiModels.engine.title")}
                </StyledTypography>
                <Box display="flex" alignItems="center" gap={0.5}>
                    <StyledTypography
                        variant="h6"
                        fontWeight={700}
                        lineHeight={1.3}
                    >
                        {isPending
                            ? "ComfyUI…"
                            : t(
                                  online
                                      ? "pages.admin.aiModels.engine.online"
                                      : "pages.admin.aiModels.engine.offline",
                              )}
                    </StyledTypography>
                    {data && <ErrorDataButton errorData={data.errorData} />}
                </Box>
                {data && (
                    <StyledTypography variant="body2" color="text.secondary">
                        {online
                            ? facts.join(" · ")
                            : t("pages.admin.aiModels.engine.offlineHint", {
                                  url: data.url,
                              })}
                    </StyledTypography>
                )}
                {data && (
                    <ClientDate
                        date={data.checkedAt}
                        variant="caption"
                        color="text.disabled"
                        format={(d, locale) =>
                            `${data.url} · ${t(
                                "pages.admin.aiModels.engine.checked",
                                {
                                    time: relativeTime({ date: d, locale }),
                                },
                            )}`
                        }
                    />
                )}
            </Box>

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
    );
}
