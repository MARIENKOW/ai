"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ACTIVE_TASK_STATUSES, PagedResult, TaskDto } from "@myorg/shared/dto";
import { taskKeys } from "@/lib/tanstack/keys";
import { TaskParams, defaultTaskParams } from "@/lib/tanstack/listDefaults";
import TaskService from "@/services/task/task.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import { showModelSettingsError } from "@/components/aiModels/modelSettingsError";
import { useModelSettingsPush } from "@/components/aiModels/useModelSettingsPush";

export { defaultTaskParams };

const service = new TaskService($apiAdminClient);

export const isActiveTask = (task: Pick<TaskDto, "status">) =>
    ACTIVE_TASK_STATUSES.includes(task.status);

export function useTasks(params: TaskParams) {
    return useQuery({
        queryKey: taskKeys.list(params),
        queryFn: () => service.getAll(params).then((r) => r.data),
        placeholderData: (prev) => prev,
    });
}

/** Сколько задач в работе — бейдж в сайдбаре и индикатор в шапке */
export function useActiveTaskCount() {
    return useQuery({
        queryKey: taskKeys.activeCount(),
        queryFn: () => service.activeCount().then((r) => r.data.count),
        staleTime: 30_000,
    });
}

/** Активные задачи — для выпадающего списка индикатора в шапке */
export function useActiveTasks() {
    return useTasks({ page: 1, status: "active" });
}

const PERSONA_GENERATIONS_LIMIT = 50;

/** Генерации по персоне (активные и недавние) — для плашки и шторки «Генерация» в наборе */
export function usePersonaGenerations(personaId: string) {
    return useTasks({
        page: 1,
        status: "all",
        personaId,
        type: "GENERATE_DATASET_IMAGES",
        limit: PERSONA_GENERATIONS_LIMIT,
    });
}

/** Обучения LoRA по персоне (активные и недавние) — прогресс и ошибки версий во вкладке «Модели» */
export function usePersonaTrainings(personaId: string) {
    return useTasks({
        page: 1,
        status: "all",
        personaId,
        type: "TRAIN_LORA",
        limit: PERSONA_GENERATIONS_LIMIT,
    });
}

/** «Описать фото» по персоне (активные и недавние) — текст описания в просмотре фото */
export function usePersonaDescriptions(personaId: string) {
    return useTasks({
        page: 1,
        status: "all",
        personaId,
        type: "DESCRIBE_DATASET_IMAGES",
        limit: PERSONA_GENERATIONS_LIMIT,
    });
}

type TaskList = PagedResult<TaskDto> | undefined;

/**
 * Кэш задач: точечное обновление задачи (из SSE или ответа на действие) во всех списках
 * и в карточке; списки, где задачи ещё нет или где она могла выпасть из фильтра, — перечитываем.
 */
export function useTaskCache() {
    const queryClient = useQueryClient();

    function upsert(task: TaskDto): { known: boolean } {
        queryClient.setQueryData(taskKeys.detail(task.id), task);
        let known = false;
        queryClient.setQueriesData<TaskList>(
            { queryKey: taskKeys.lists() },
            (old) => {
                if (!old) return old;
                if (!old.data.some((t) => t.id === task.id)) return old;
                known = true;
                return {
                    ...old,
                    data: old.data.map((t) => (t.id === task.id ? task : t)),
                };
            },
        );
        return { known };
    }

    function syncLists() {
        queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    }

    function syncCount() {
        queryClient.invalidateQueries({ queryKey: taskKeys.activeCount() });
    }

    function syncAll() {
        queryClient.invalidateQueries({ queryKey: taskKeys.all });
    }

    return { upsert, syncLists, syncCount, syncAll };
}

export function useCancelTask() {
    const t = useTranslations();
    const { upsert, syncLists, syncCount } = useTaskCache();

    return useMutation({
        mutationFn: (id: string) => service.cancel(id).then((r) => r.data),
        onSuccess: (task) => {
            upsert(task);
            snackbarSuccess(t("pages.admin.tasks.feedback.cancelRequested"));
        },
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => {
            syncLists();
            syncCount();
        },
    });
}

/** Крестик на плитке генерации: это фото не делать (или прервать, если уже идёт) */
export function useSkipTaskItem() {
    const t = useTranslations();
    const { upsert } = useTaskCache();

    return useMutation({
        mutationFn: ({ id, index }: { id: string; index: number }) =>
            service.skip(id, index).then((r) => r.data),
        onSuccess: (task) => upsert(task),
        onError: (error) => errorHandler({ error, t }),
    });
}

/** «Проверить сейчас»: процесс задачи пропал (перезапуск сервера) — продолжить немедленно */
export function useCheckTask() {
    const t = useTranslations();
    const { upsert, syncLists } = useTaskCache();

    return useMutation({
        mutationFn: (id: string) => service.check(id).then((r) => r.data),
        onSuccess: (task) => upsert(task),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => syncLists(),
    });
}

/**
 * «Проверить сейчас», пока генерация ждёт ComfyUI: внеочередная проверка,
 * таймер и счётчик попыток не меняются. Ответ — жив ли ComfyUI (null — уже не ждёт).
 */
export function useProbeTask() {
    const t = useTranslations();

    return useMutation({
        mutationFn: (id: string) => service.probe(id).then((r) => r.data),
        onError: (error) => errorHandler({ error, t }),
    });
}

/** Как часто спрашиваем «есть ли исполнитель», пока есть незавершённые задачи */
const WORKERS_POLL_MS = 10_000;

/**
 * Исполнители задач: живы ли и место задач в очереди. Опрашиваем только пока есть
 * незавершённые задачи (enabled) — иначе вопрос «кто выполнит» не стоит
 */
export function useTaskWorkers(enabled: boolean) {
    return useQuery({
        queryKey: taskKeys.workers(),
        queryFn: () => service.workers().then((r) => r.data),
        enabled,
        refetchInterval: enabled ? WORKERS_POLL_MS : false,
        staleTime: WORKERS_POLL_MS / 2,
    });
}

/**
 * «Продолжить» ту же задачу после ошибки / отмены / прерывания: снова в очередь,
 * готовые фото остаются, делаются только несделанные
 */
export function useResumeTask() {
    const t = useTranslations();
    const openSettings = useModelSettingsPush();
    const { upsert, syncLists, syncCount } = useTaskCache();

    return useMutation({
        mutationFn: (id: string) => service.resume(id).then((r) => r.data),
        onSuccess: (task) => {
            upsert(task);
            snackbarSuccess(t("pages.admin.tasks.feedback.resumed"));
        },
        onError: (error) => {
            // Изменились настройки модели / версия весов не скачана — с кнопкой «Открыть настройки»
            if (
                !showModelSettingsError(
                    error,
                    t("pages.admin.aiModels.params.openSettings"),
                    openSettings,
                )
            ) {
                errorHandler({ error, t });
            }
        },
        onSettled: () => {
            syncLists();
            syncCount();
        },
    });
}

export function useRetryTask() {
    const t = useTranslations();
    const openSettings = useModelSettingsPush();
    const { syncLists, syncCount } = useTaskCache();

    return useMutation({
        mutationFn: (id: string) => service.retry(id).then((r) => r.data),
        onSuccess: () =>
            snackbarSuccess(t("pages.admin.tasks.feedback.retried")),
        onError: (error) => {
            // «Доделать»: изменились настройки модели / версия весов не скачана — с кнопкой
            if (
                !showModelSettingsError(
                    error,
                    t("pages.admin.aiModels.params.openSettings"),
                    openSettings,
                )
            ) {
                errorHandler({ error, t });
            }
        },
        onSettled: () => {
            syncLists();
            syncCount();
        },
    });
}
