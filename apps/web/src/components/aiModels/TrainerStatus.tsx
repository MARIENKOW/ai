"use client";

import ModelTrainingOutlinedIcon from "@mui/icons-material/ModelTrainingOutlined";
import { useTranslations } from "next-intl";
import { ServiceStatusCard } from "@/components/aiModels/ServiceStatusCard";
import { useAiTrainerStatus } from "@/hooks/tanstack/useAiModels";

/** Программа обучения LoRA: подключён ли AI-Toolkit, папка результатов, обучения в работе */
export function TrainerStatus() {
    const t = useTranslations();
    const { data, isPending, isFetching, refetch } = useAiTrainerStatus();
    const online = data?.online ?? false;

    const facts = data?.online
        ? [
              t("pages.admin.aiModels.trainer.jobs", {
                  running: data.jobsRunning,
                  queued: data.jobsQueued,
              }),
              data.trainingFolder &&
                  t("pages.admin.aiModels.trainer.folder", {
                      folder: data.trainingFolder,
                  }),
          ].filter((f): f is string => Boolean(f))
        : [];

    return (
        <ServiceStatusCard
            icon={<ModelTrainingOutlinedIcon />}
            title={t("pages.admin.aiModels.trainer.title")}
            pendingLabel="AI-Toolkit…"
            label={t(
                online
                    ? "pages.admin.aiModels.trainer.online"
                    : "pages.admin.aiModels.trainer.offline",
            )}
            pending={isPending}
            online={online}
            facts={facts}
            offlineHint={t("pages.admin.aiModels.trainer.offlineHint", {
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
