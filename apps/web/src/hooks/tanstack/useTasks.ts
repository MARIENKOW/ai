"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ACTIVE_TASK_STATUSES, PagedResult, TaskDto } from "@myorg/shared/dto";
import { DemoTaskParamsInput } from "@myorg/shared/form";
import { taskKeys } from "@/lib/tanstack/keys";
import { TaskParams, defaultTaskParams } from "@/lib/tanstack/listDefaults";
import TaskService from "@/services/task/task.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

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

export function useRetryTask() {
    const t = useTranslations();
    const { syncLists, syncCount } = useTaskCache();

    return useMutation({
        mutationFn: (id: string) => service.retry(id).then((r) => r.data),
        onSuccess: () =>
            snackbarSuccess(t("pages.admin.tasks.feedback.retried")),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => {
            syncLists();
            syncCount();
        },
    });
}

export function useRunDemoTask() {
    const t = useTranslations();
    const { syncLists, syncCount } = useTaskCache();

    return useMutation({
        mutationFn: (body: DemoTaskParamsInput) =>
            service.runDemo(body).then((r) => r.data),
        onSuccess: () =>
            snackbarSuccess(t("pages.admin.tasks.feedback.demoStarted")),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => {
            syncLists();
            syncCount();
        },
    });
}
