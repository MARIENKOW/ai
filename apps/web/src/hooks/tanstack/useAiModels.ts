"use client";

import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
    AiCapability,
    AiLoaderSlot,
    AiModelParamsDto,
    AiModelsOverviewDto,
} from "@myorg/shared/dto";
import {
    SaveModelLoraDtoInput,
    SaveModelVersionDtoInput,
    UpdateAiModelParamsDtoInput,
    UpdateMyAiModelParamsDtoInput,
} from "@myorg/shared/form";
import { HTTP_STATUSES } from "@myorg/shared/http";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarWarning } from "@/utils/snackbar/snackbar.warning";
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

/** Отвечает ли AI-Toolkit (обучение LoRA) — перепроверяем раз в 30 с, пока страница открыта */
export function useAiTrainerStatus() {
    return useQuery({
        queryKey: aiModelKeys.trainer(),
        queryFn: () => service.getTrainer().then((r) => r.data),
        refetchInterval: ENGINE_REFETCH_MS,
    });
}

/**
 * Включённые модели, которые запускаются на этом железе — для выпадающих списков.
 * capabilities — модель должна уметь все (например, обучение LoRA + видео).
 */
export function useAvailableAiModels(
    capabilities?: AiCapability[],
    { withFiles = false }: { withFiles?: boolean } = {},
) {
    const key =
        (capabilities?.length ? [...capabilities].sort().join(",") : "all") +
        (withFiles ? ":files" : "");
    return useQuery({
        queryKey: aiModelKeys.available(key),
        queryFn: () =>
            service.getAvailable(capabilities, withFiles).then((r) => r.data),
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

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

/**
 * Настройки модели: «по умолчанию» и замки — страница модели (SUPERADMIN).
 * weights — чьи настройки (версия весов); пока грузится другая — видна прежняя
 */
export function useAiModelParams(id: string, weights?: string) {
    return useQuery({
        queryKey: aiModelKeys.params(id, weights),
        queryFn: () => service.getParams(id, weights).then((r) => r.data),
        placeholderData: keepPreviousData,
    });
}

/**
 * Мои значения настроек модели (enabled: false — не загружать, например модель ещё не выбрана).
 * weights — у какой версии весов; нет — у выбранной мной
 */
export function useMyAiModelParams(
    id: string,
    enabled = true,
    weights?: string,
) {
    return useQuery({
        queryKey: aiModelKeys.mine(id, weights),
        queryFn: () => service.getMine(id, weights).then((r) => r.data),
        enabled: enabled && !!id,
        // Та же модель, другая версия — пока грузится, видна прежняя
        placeholderData: (prev) => (prev?.modelId === id ? prev : undefined),
    });
}

/**
 * Сохранить настройки модели. «По умолчанию» влияют на «мои» у всех — после сохранения
 * помечаем устаревшими оба вида. Изменили в другом окне (409) — подгружаем свежие.
 * Ошибки полей (вне границ, закрыто) отдаём форме через onFieldErrors.
 */
function useSaveParams<B>(
    kind: "params" | "mine",
    save: (id: string, body: B) => Promise<AiModelParamsDto>,
) {
    const t = useTranslations();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, body }: { id: string; body: B }) => save(id, body),
        onSuccess: (data) => {
            queryClient.setQueryData(
                aiModelKeys[kind](data.modelId, data.weightsId),
                data,
            );
            // Выбор версии общий для модели, «по умолчанию» влияют на «мои» —
            // устарели все версии обоих видов (кроме только что полученной)
            queryClient.invalidateQueries({
                queryKey: aiModelKeys.all,
                predicate: (q) =>
                    (q.queryKey[1] === "mine" || q.queryKey[1] === "params") &&
                    q.queryKey[2] === data.modelId &&
                    !(
                        q.queryKey[1] === kind &&
                        q.queryKey[3] === data.weightsId
                    ),
            });
            // Версия по умолчанию видна в карточке модели (реестр, списки выбора)
            if (kind === "params") {
                queryClient.invalidateQueries({
                    queryKey: aiModelKeys.all,
                    predicate: (q) =>
                        q.queryKey[1] === "registry" ||
                        q.queryKey[1] === "available",
                });
            }
            snackbarSuccess(t("pages.admin.aiModels.params.saved"));
        },
        onError: (error, { id }) => {
            if (isConflict(error)) {
                snackbarWarning(t("pages.admin.aiModels.params.conflict"));
                queryClient.invalidateQueries({
                    queryKey: [...aiModelKeys.all, kind, id],
                });
                return;
            }
            // Ошибки полей покажет форма; остальное — уведомлением
            const fields = (error as { data?: { fields?: object } }).data
                ?.fields;
            if (!fields) errorHandler({ error, t });
        },
    });
}

export function useSaveAiModelParams() {
    return useSaveParams<UpdateAiModelParamsDtoInput>("params", (id, body) =>
        service.setParams(id, body).then((r) => r.data),
    );
}

export function useSaveMyAiModelParams() {
    return useSaveParams<UpdateMyAiModelParamsDtoInput>("mine", (id, body) =>
        service.setMine(id, body).then((r) => r.data),
    );
}

// ── Загруженные LoRA (страница модели) ───────────────────────────────────────

/** LoRA семейства модели; кэш общий для всех моделей семейства */
export function useModelLoras(modelId: string, family: string) {
    return useQuery({
        queryKey: aiModelKeys.loras(family),
        queryFn: () => service.getLoras(modelId).then((r) => r.data),
    });
}

/** Файлы в папках LoRA ComfyUI — для выбора в окне «Добавить LoRA» */
export function useModelLoraFiles(modelId: string, enabled: boolean) {
    return useQuery({
        queryKey: aiModelKeys.loraFiles(),
        queryFn: () => service.getLoraFiles(modelId).then((r) => r.data),
        enabled,
        staleTime: 10_000,
    });
}

/**
 * Добавить / изменить LoRA. Ошибки полей (файл уже добавлен…) разбирает форма —
 * поэтому onError здесь нет
 */
export function useSaveModelLora(modelId: string, family: string) {
    const t = useTranslations();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            loraId,
            body,
        }: {
            loraId?: string;
            body: SaveModelLoraDtoInput;
        }) =>
            (loraId
                ? service.updateLora(modelId, loraId, body)
                : service.createLora(modelId, body)
            ).then((r) => r.data),
        onSuccess: (lora, { loraId }) => {
            snackbarSuccess(
                loraId
                    ? t("pages.admin.aiModels.loras.feedback.updated")
                    : t("pages.admin.aiModels.loras.feedback.created", {
                          name: lora.name,
                      }),
            );
        },
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: aiModelKeys.loras(family),
            }),
    });
}

/** Удалить LoRA (только описание — файл в ComfyUI остаётся) */
export function useDeleteModelLora(modelId: string, family: string) {
    const t = useTranslations();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (loraId: string) => service.deleteLora(modelId, loraId),
        onSuccess: () =>
            snackbarSuccess(t("pages.admin.aiModels.loras.feedback.deleted")),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () =>
            queryClient.invalidateQueries({
                queryKey: aiModelKeys.loras(family),
            }),
    });
}

// ── Версии весов (страница модели, SUPERADMIN) ──────────────────────────────

/** Файлы папки ComfyUI для слота — выбор в окне «Добавить версию» */
export function useModelVersionFiles(
    modelId: string,
    slot: AiLoaderSlot,
    enabled: boolean,
) {
    return useQuery({
        queryKey: aiModelKeys.versionFiles(modelId, slot),
        queryFn: () =>
            service.getVersionFiles(modelId, slot).then((r) => r.data),
        enabled,
        staleTime: 10_000,
    });
}

/**
 * Версия весов добавилась / изменилась / удалилась: модель в реестре (список версий,
 * их настройки) и настройки модели у всех версий
 */
function useInvalidateVersions(modelId: string) {
    const queryClient = useQueryClient();
    return () =>
        queryClient.invalidateQueries({
            queryKey: aiModelKeys.all,
            predicate: (q) =>
                q.queryKey[1] === "registry" ||
                q.queryKey[1] === "available" ||
                ((q.queryKey[1] === "params" || q.queryKey[1] === "mine") &&
                    q.queryKey[2] === modelId),
        });
}

/** Добавить / изменить версию весов. Ошибки полей разбирает форма — onError здесь нет */
export function useSaveModelVersion(modelId: string) {
    const t = useTranslations();
    const invalidate = useInvalidateVersions(modelId);
    return useMutation({
        mutationFn: ({
            versionId,
            body,
        }: {
            versionId?: string;
            body: SaveModelVersionDtoInput;
        }) =>
            (versionId
                ? service.updateVersion(modelId, versionId, body)
                : service.createVersion(modelId, body)
            ).then((r) => r.data),
        onSuccess: (_, { versionId, body }) => {
            snackbarSuccess(
                versionId
                    ? t("pages.admin.aiModels.versions.feedback.updated")
                    : t("pages.admin.aiModels.versions.feedback.created", {
                          name: body.label,
                      }),
            );
        },
        onSettled: invalidate,
    });
}

/** Удалить версию (не основную; файлы в ComfyUI остаются) */
export function useDeleteModelVersion(modelId: string) {
    const t = useTranslations();
    const invalidate = useInvalidateVersions(modelId);
    return useMutation({
        mutationFn: (versionId: string) =>
            service.deleteVersion(modelId, versionId),
        onSuccess: () =>
            snackbarSuccess(
                t("pages.admin.aiModels.versions.feedback.deleted"),
            ),
        onError: (error) => errorHandler({ error, t }),
        onSettled: invalidate,
    });
}

/** Сделать версию основной (у основной должны быть все файлы — иначе сервер откажет) */
export function useSetMainModelVersion(modelId: string) {
    const t = useTranslations();
    const invalidate = useInvalidateVersions(modelId);
    return useMutation({
        mutationFn: (versionId: string) =>
            service.setMainVersion(modelId, versionId),
        onSuccess: () =>
            snackbarSuccess(
                t("pages.admin.aiModels.versions.feedback.mainSet"),
            ),
        onError: (error) => errorHandler({ error, t }),
        onSettled: invalidate,
    });
}
