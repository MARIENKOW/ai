"use client";

import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import { useTranslations } from "next-intl";
import { ServiceStatusCard } from "@/components/aiModels/ServiceStatusCard";
import { useAiEngineStatus } from "@/hooks/tanstack/useAiModels";

/** Движок генерации: подключён ли ComfyUI, версия, устройство, память, очередь */
export function EngineStatus() {
    const t = useTranslations();
    const { data, isPending, isFetching, refetch } = useAiEngineStatus();
    const online = data?.online ?? false;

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
          ].filter((f): f is string => Boolean(f))
        : [];

    return (
        <ServiceStatusCard
            icon={<HubOutlinedIcon />}
            title={t("pages.admin.aiModels.engine.title")}
            pendingLabel="ComfyUI…"
            label={t(
                online
                    ? "pages.admin.aiModels.engine.online"
                    : "pages.admin.aiModels.engine.offline",
            )}
            pending={isPending}
            online={online}
            facts={facts}
            offlineHint={t("pages.admin.aiModels.engine.offlineHint", {
                url: data?.url ?? "",
            })}
            url={data?.url}
            checkedAt={data?.checkedAt}
            errorData={data?.errorData}
            refreshing={isFetching}
            onRefresh={() => refetch()}
        />
    );
}
