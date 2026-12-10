"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { TaskDto, TaskStatus } from "@myorg/shared/dto";
import { useRouter } from "@/i18n/navigation";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";
import { isActiveTask, useTaskCache } from "@/hooks/tanstack/useTasks";
import { datasetKeys, personaKeys } from "@/lib/tanstack/keys";
import { TASK_EVENTS_PATH } from "@/services/task/task.service";
import AuthAdminService from "@/services/auth/admin/auth.admin.service";
import { $apiClient } from "@/utils/api/fetch.client";
import { API_CLIENT_BASE_URL } from "@/utils/api/urls.client";
import { taskError, taskTypeName } from "@/components/task/taskText";
import { taskHref } from "@/components/task/taskHref";

const { refresh } = new AuthAdminService($apiClient);

/** Паузы перед переподключением: 1 с → 2 с → 5 с → 10 с (и дальше 10 с) */
const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000];
/** Список пересчитываем не чаще — события прогресса идут часто */
const LIST_SYNC_DEBOUNCE_MS = 400;

interface TaskEventsState {
    /** Поток живых обновлений подключён */
    connected: boolean;
}

const TaskEventsContext = createContext<TaskEventsState>({ connected: false });

/** «Описать фото» для одного фото (в просмотре) — без всплывающих уведомлений */
const describesOnePhoto = (task: TaskDto) => {
    const ids = (task.params as { imageIds?: unknown }).imageIds;
    return (
        task.type === "DESCRIBE_DATASET_IMAGES" &&
        Array.isArray(ids) &&
        ids.length === 1
    );
};

export const useTaskEvents = () => useContext(TaskEventsContext);

/**
 * Живые обновления задач (SSE) для всей админки:
 * - обновляет кэш задач (карточки, списки, счётчик активных);
 * - по завершении задачи — уведомление со ссылкой и обновление данных персоны;
 * - сам переподключается; перед переподключением обновляет токен (EventSource не умеет 401).
 */
export function TaskEventsProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const t = useTranslations();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { admin } = useAdminAuth();
    const { upsert, syncLists, syncCount, syncAll } = useTaskCache();
    const [connected, setConnected] = useState(false);

    // Последний известный статус задач — чтобы заметить переход «в работе» → «готово»
    const statuses = useRef(new Map<string, TaskStatus>());
    /** Сколько готовых фото уже видели у задач генерации — чтобы обновлять набор по мере готовности */
    const generated = useRef(new Map<string, number>());
    // Колбэки — через ref, чтобы не переподключаться при каждом рендере
    const handlers = useRef({
        t,
        router,
        upsert,
        syncLists,
        syncCount,
        syncAll,
        queryClient,
    });
    useEffect(() => {
        handlers.current = {
            t,
            router,
            upsert,
            syncLists,
            syncCount,
            syncAll,
            queryClient,
        };
    });

    const adminId = admin?.id;

    useEffect(() => {
        if (!adminId) return;
        let source: EventSource | null = null;
        let attempt = 0;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let listTimer: ReturnType<typeof setTimeout> | null = null;
        let disposed = false;

        const syncListsSoon = () => {
            if (listTimer) return;
            listTimer = setTimeout(() => {
                listTimer = null;
                handlers.current.syncLists();
            }, LIST_SYNC_DEBOUNCE_MS);
        };

        const notify = (task: TaskDto) => {
            const { t, router } = handlers.current;
            const ok = task.status === "SUCCEEDED";
            const datasetId = (task.params as { datasetId?: unknown })
                .datasetId;
            const generation =
                task.type === "GENERATE_DATASET_IMAGES" &&
                !!task.persona &&
                typeof datasetId === "string";
            // «Подписать фото» (пачкой, одиночное «Описать» без уведомлений) — тоже в набор
            const captioning =
                task.type === "DESCRIBE_DATASET_IMAGES" &&
                !!task.persona &&
                typeof datasetId === "string";
            const toDataset = generation || captioning;
            const made = Array.isArray(task.result?.imageIds)
                ? task.result.imageIds.length
                : 0;

            const title = [
                t(
                    `tasks.notify.${task.status as "SUCCEEDED" | "FAILED" | "INTERRUPTED"}`,
                    { type: taskTypeName(t, task) },
                ),
                generation && made > 0
                    ? t("tasks.notify.generated", { count: made })
                    : null,
                captioning && made > 0
                    ? t("tasks.notify.described", { count: made })
                    : null,
                // Обучение LoRA — какая версия
                task.type === "TRAIN_LORA" &&
                typeof task.result?.version === "number"
                    ? t("tasks.notify.trained", {
                          version: task.result.version,
                      })
                    : null,
            ]
                .filter(Boolean)
                .join(" · ");
            // Что случилось — сразу в уведомлении; кому — персона
            const description = [taskError(t, task), task.persona?.name]
                .filter(Boolean)
                .join(" · ");

            // Туда, где задача видна: набор (ошибка — сразу открытая шторка с ней), иначе персона
            const href = taskHref(task, !ok);
            const options = {
                position: "bottom-right" as const,
                description: description || undefined,
                ...(href && {
                    action: {
                        label: toDataset
                            ? t(
                                  ok
                                      ? "tasks.notify.show"
                                      : "tasks.notify.details",
                              )
                            : t("tasks.notify.open"),
                        onClick: () => router.push(href),
                    },
                }),
            };
            if (ok) toast.success(title, options);
            else toast.error(title, options);
        };

        const onTask = (event: MessageEvent<string>) => {
            let task: TaskDto;
            try {
                task = JSON.parse(event.data) as TaskDto;
            } catch {
                return;
            }
            const { upsert, syncCount, queryClient } = handlers.current;
            const prev = statuses.current.get(task.id);
            statuses.current.set(task.id, task.status);

            const { known } = upsert(task);
            if (!known || prev !== task.status) syncListsSoon();
            if (prev !== task.status) syncCount();

            // Генерация в набор / подписи («Описать» с сохранением): готовое — сразу в сетку,
            // не дожидаясь конца задачи
            if (
                (task.type === "GENERATE_DATASET_IMAGES" ||
                    task.type === "DESCRIBE_DATASET_IMAGES") &&
                task.persona
            ) {
                const ready = Array.isArray(task.result?.imageIds)
                    ? task.result.imageIds.length
                    : 0;
                if (ready !== (generated.current.get(task.id) ?? 0)) {
                    generated.current.set(task.id, ready);
                    queryClient.invalidateQueries({
                        queryKey: datasetKeys.all(task.persona.id),
                    });
                }
            }

            const finished = !isActiveTask(task);
            if (
                finished &&
                prev &&
                prev !== task.status &&
                isActiveTask({ status: prev })
            ) {
                // «Описать» одно фото — результат и ошибка видны прямо в просмотре фото
                if (task.status !== "CANCELLED" && !describesOnePhoto(task))
                    notify(task);
                // Задача по персоне закончилась — её фото/модели могли измениться
                if (task.persona) {
                    queryClient.invalidateQueries({
                        queryKey: personaKeys.detail(task.persona.id),
                    });
                    queryClient.invalidateQueries({
                        queryKey: datasetKeys.all(task.persona.id),
                    });
                }
            }
        };

        const connect = () => {
            if (disposed) return;
            source = new EventSource(
                `${API_CLIENT_BASE_URL}${TASK_EVENTS_PATH}`,
                {
                    withCredentials: true,
                },
            );
            source.addEventListener("ready", () => {
                attempt = 0;
                setConnected(true);
                // Пока были без связи, могли пропустить события — перечитываем
                handlers.current.syncAll();
            });
            source.addEventListener("task", onTask as EventListener);
            source.onerror = () => {
                // Обрыв, конец 15-минутного потока или 401 — переподключаемся сами
                source?.close();
                source = null;
                setConnected(false);
                const delay =
                    RECONNECT_DELAYS_MS[
                        Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)
                    ];
                attempt += 1;
                reconnectTimer = setTimeout(() => {
                    // Возможно, истёк токен — обновляем (ошибку игнорируем: при выходе сработает общий редирект)
                    refresh()
                        .catch(() => undefined)
                        .finally(connect);
                }, delay);
            };
        };

        connect();
        return () => {
            disposed = true;
            source?.close();
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (listTimer) clearTimeout(listTimer);
            setConnected(false);
        };
    }, [adminId]);

    return (
        <TaskEventsContext.Provider value={{ connected }}>
            {children}
        </TaskEventsContext.Provider>
    );
}
