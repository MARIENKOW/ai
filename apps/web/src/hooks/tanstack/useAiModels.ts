"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AiCapability, AiModelsOverviewDto } from "@myorg/shared/dto";
import { aiModelKeys } from "@/lib/tanstack/keys";
import AiModelsService from "@/services/aiModels/aiModels.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

const service = new AiModelsService($apiAdminClient);
const ENGINE_REFETCH_MS = 30_000;

/** Весь реестр со статусами — для страницы «Базовые модели» */
export function useAiModelRegistry() {
    return useQuery({
        queryKey: aiModelKeys.registry(),
        queryFn: () => service.getAll().then((r) => r.data),
    });
}

/** Отвечает ли ComfyUI — перепроверяем раз в 30 с, пока страница открыта */
export function useAiEngineStatus() {
    return useQuery({
        queryKey: aiModelKeys.engine(),
        queryFn: () => service.getEngine().then((r) => r.data),
        refetchInterval: ENGINE_REFETCH_MS,
    });
}

/**
 * Включённые модели, которые запускаются на этом железе — для выпадающих списков.
 * capabilities — модель должна уметь все (например, обучение LoRA + видео).
 */
export function useAvailableAiModels(capabilities?: AiCapability[]) {
    const key = capabilities?.length
        ? [...capabilities].sort().join(",")
        : undefined;
    return useQuery({
        queryKey: aiModelKeys.available(key),
        queryFn: () => service.getAvailable(capabilities).then((r) => r.data),
    });
}

/**
 * Каждая мутация реестра возвращает полный обзор — кладём его в кэш сразу,
 * а списки «доступных» помечаем устаревшими.
 */
function useRegistryCache() {
    const queryClient = useQueryClient();
    return {
        set(overview: AiModelsOverviewDto) {
            queryClient.setQueryData(aiModelKeys.registry(), overview);
            queryClient.invalidateQueries({
                queryKey: aiModelKeys.all,
                predicate: (q) => q.queryKey[1] === "available",
            });
        },
        sync() {
            queryClient.invalidateQueries({ queryKey: aiModelKeys.registry() });
        },
    };
}

export function useToggleAiModel() {
    const t = useTranslations();
    const cache = useRegistryCache();

    return useMutation({
        mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
            service.setEnabled(id, { enabled }).then((r) => r.data),
        onSuccess: (overview, { enabled }) => {
            cache.set(overview);
            snackbarSuccess(
                t(
                    enabled
                        ? "pages.admin.aiModels.feedback.enabled"
                        : "pages.admin.aiModels.feedback.disabled",
                ),
            );
        },
        onError: (error) => {
            errorHandler({ error, t });
            cache.sync();
        },
    });
}

export function useSetDefaultAiModel() {
    const t = useTranslations();
    const cache = useRegistryCache();

    return useMutation({
        mutationFn: ({
            capability,
            modelId,
        }: {
            capability: AiCapability;
            modelId: string | null;
        }) =>
            (modelId
                ? service.setDefault(capability, { modelId })
                : service.clearDefault(capability)
            ).then((r) => r.data),
        onSuccess: (overview, { modelId }) => {
            cache.set(overview);
            snackbarSuccess(
                t(
                    modelId
                        ? "pages.admin.aiModels.feedback.defaultSet"
                        : "pages.admin.aiModels.feedback.defaultCleared",
                ),
            );
        },
        onError: (error) => {
            errorHandler({ error, t });
            cache.sync();
        },
    });
}
