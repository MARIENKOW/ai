"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AiCapability, LoraDto } from "@myorg/shared/dto";
import { CreateLoraDtoOutput, UpdateLoraDtoOutput } from "@myorg/shared/form";
import { HTTP_STATUSES } from "@myorg/shared/http";
import { loraKeys, personaKeys } from "@/lib/tanstack/keys";
import LoraService from "@/services/persona/lora.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarInfo } from "@/utils/snackbar/snackbar.info";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import { snackbarWarning } from "@/utils/snackbar/snackbar.warning";
import { useTaskCache } from "@/hooks/tanstack/useTasks";

const service = new LoraService($apiAdminClient);

/** Пока что-то учится — перечитываем (чекпоинты и тестовые фото появляются по ходу) */
const LIVE_REFETCH_MS = 20_000;

/**
 * LoRA персоны. Пока что-то учится (идёт задача, есть «учащаяся» LoRA или у AI-Toolkit ещё
 * идёт задача остановленной у нас) — перечитываем: сервер при этом сверяет их с самим AI-Toolkit
 */
export function useLoras(personaId: string, taskActive: boolean) {
    return useQuery({
        queryKey: loraKeys.all(personaId),
        queryFn: () => service.getAll(personaId).then((r) => r.data),
        refetchInterval: (query) =>
            taskActive ||
            query.state.data?.some((l) => l.status === "TRAINING" || l.live)
                ? LIVE_REFETCH_MS
                : false,
    });
}

/** LoRA для выбора в генерации / «Дополнить» выбранной модели; модели нет — не спрашиваем */
export function useLoraOptions(
    personaId: string,
    modelId: string | null,
    capability: AiCapability,
) {
    return useQuery({
        queryKey: loraKeys.options(personaId, modelId ?? "", capability),
        queryFn: () =>
            service
                .options(personaId, modelId!, capability)
                .then((r) => r.data),
        enabled: !!modelId,
    });
}

/** Отказы API по LoRA (409) — понятным текстом; остальное — общий обработчик */
const CONFLICTS: Record<string, string> = {
    "lora.training": "pages.admin.personas.lorasTab.errors.training",
    "lora.datasetBusy": "pages.admin.personas.lorasTab.errors.datasetBusy",
    "lora.trainerOffline":
        "pages.admin.personas.lorasTab.errors.trainerOffline",
};

/** 409 по LoRA → текст; true — обработано */
export function useLoraConflict() {
    const t = useTranslations();
    return (error: unknown): boolean => {
        const message = (error as { message?: string } | null)?.message;
        if (
            isApiErrorResponse(error) &&
            (error as unknown as { status: number }).status ===
                HTTP_STATUSES.Conflict.status &&
            message &&
            CONFLICTS[message]
        ) {
            snackbarWarning(t(CONFLICTS[message] as never));
            return true;
        }
        return false;
    };
}

function useLoraErrorHandler() {
    const t = useTranslations();
    const conflict = useLoraConflict();
    return (error: unknown) => {
        if (!conflict(error)) errorHandler({ error, t });
    };
}

/** Список LoRA + счётчик LoRA у персоны и в списке персон */
export function useLoraCache(personaId: string) {
    const queryClient = useQueryClient();
    return {
        sync() {
            queryClient.invalidateQueries({
                queryKey: loraKeys.all(personaId),
            });
            queryClient.invalidateQueries({
                queryKey: personaKeys.detail(personaId),
            });
            queryClient.invalidateQueries({ queryKey: personaKeys.lists() });
        },
        /** Подменить одну LoRA в списке ответом сервера */
        put(lora: LoraDto) {
            queryClient.setQueryData(
                loraKeys.all(personaId),
                (old: LoraDto[] | undefined) =>
                    old?.some((l) => l.id === lora.id)
                        ? old.map((l) => (l.id === lora.id ? lora : l))
                        : [lora, ...(old ?? [])],
            );
        },
    };
}

/**
 * «Начать обучение». Ошибки (поля, настройки «Настроить», 409) разбирает окно —
 * поэтому onError здесь нет
 */
export function useCreateLora(personaId: string) {
    const t = useTranslations();
    const { syncLists, syncCount } = useTaskCache();
    const cache = useLoraCache(personaId);

    return useMutation({
        mutationFn: (body: CreateLoraDtoOutput) =>
            service.create(personaId, body).then((r) => r.data),
        onSuccess: (lora) => {
            cache.put(lora);
            snackbarSuccess(
                t("pages.admin.personas.lorasTab.feedback.started"),
            );
        },
        onSettled: () => {
            cache.sync();
            syncLists();
            syncCount();
        },
    });
}

export function useUpdateLora(personaId: string) {
    const t = useTranslations();
    const onError = useLoraErrorHandler();
    const cache = useLoraCache(personaId);

    return useMutation({
        mutationFn: ({ id, body }: { id: string; body: UpdateLoraDtoOutput }) =>
            service.update(personaId, id, body).then((r) => r.data),
        onSuccess: (lora, { body }) => {
            cache.put(lora);
            snackbarSuccess(
                t(
                    body.selectedStep !== undefined
                        ? "pages.admin.personas.lorasTab.card.selected"
                        : "pages.admin.personas.lorasTab.feedback.updated",
                ),
            );
        },
        onError,
    });
}

export function useStopLora(personaId: string) {
    const t = useTranslations();
    const onError = useLoraErrorHandler();
    const { syncLists, syncCount } = useTaskCache();
    const cache = useLoraCache(personaId);

    return useMutation({
        mutationFn: (id: string) =>
            service.stop(personaId, id).then((r) => r.data),
        onSuccess: (lora) => {
            cache.put(lora);
            // AI-Toolkit ещё сохраняет чекпоинт — не «остановлено», а «останавливается»
            if (lora.status === "TRAINING" || lora.live) {
                snackbarInfo(
                    t("pages.admin.personas.lorasTab.feedback.stopping"),
                );
            } else {
                snackbarSuccess(
                    t("pages.admin.personas.lorasTab.feedback.stopped"),
                );
            }
        },
        onError,
        onSettled: () => {
            cache.sync();
            syncLists();
            syncCount();
        },
    });
}

export function useDeleteLora(personaId: string) {
    const t = useTranslations();
    const onError = useLoraErrorHandler();
    const cache = useLoraCache(personaId);

    return useMutation({
        mutationFn: (id: string) => service.delete(personaId, id),
        onSuccess: () =>
            snackbarSuccess(
                t("pages.admin.personas.lorasTab.feedback.deleted"),
            ),
        onError,
        onSettled: () => cache.sync(),
    });
}
