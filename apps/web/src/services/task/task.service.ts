import {
    PagedResult,
    TaskDto,
    TaskProbeDto,
    TaskWorkersDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";
import { TaskParams } from "@/lib/tanstack/listDefaults";
import { toSearchParams } from "@/utils/toSearchParams";

const { path } = FULL_PATH_ENDPOINT.tasks;
const {
    activeCount,
    events,
    cancel,
    retry,
    skip,
    check,
    probe,
    resume,
    workers,
} = ENDPOINT.tasks;

const JSON_HEADERS = { "Content-Type": "application/json" };

/** Путь SSE-потока задач (относительно API) — для EventSource */
export const TASK_EVENTS_PATH = `${path}/${events.path}`;

export default class TaskService {
    getAll: (params: TaskParams) => FetchCustomReturn<PagedResult<TaskDto>>;
    get: (id: string) => FetchCustomReturn<TaskDto>;
    activeCount: () => FetchCustomReturn<{ count: number }>;
    cancel: (id: string) => FetchCustomReturn<TaskDto>;
    retry: (id: string) => FetchCustomReturn<TaskDto>;
    /** «Продолжить» ту же задачу (готовое не переделывается) */
    resume: (id: string) => FetchCustomReturn<TaskDto>;
    /** Есть ли кому выполнять очередь и место задач в ней */
    workers: () => FetchCustomReturn<TaskWorkersDto>;
    /** «Проверить сейчас»: процесс задачи пропал — продолжить немедленно */
    check: (id: string) => FetchCustomReturn<TaskDto>;
    /** «Проверить сейчас», пока задача ждёт ComfyUI (таймер попыток не сбивает) */
    probe: (id: string) => FetchCustomReturn<TaskProbeDto>;
    /** Убрать один элемент пакета (крестик на плитке генерации) */
    skip: (id: string, index: number) => FetchCustomReturn<TaskDto>;

    constructor(api: FetchCustom) {
        this.getAll = ({ status, ...params }) => {
            // «Все» и пустые фильтры не шлём
            const query = toSearchParams({
                ...params,
                status: status === "all" ? undefined : status,
            });
            return api<PagedResult<TaskDto>>(`${path}?${query}`, {
                method: "GET",
            });
        };

        this.get = (id) => api<TaskDto>(`${path}/${id}`, { method: "GET" });

        this.activeCount = () =>
            api<{ count: number }>(`${path}/${activeCount.path}`, {
                method: "GET",
            });

        this.cancel = (id) =>
            api<TaskDto>(`${path}/${id}/${cancel.path}`, { method: "POST" });

        this.retry = (id) =>
            api<TaskDto>(`${path}/${id}/${retry.path}`, { method: "POST" });

        this.resume = (id) =>
            api<TaskDto>(`${path}/${id}/${resume.path}`, { method: "POST" });

        this.workers = () =>
            api<TaskWorkersDto>(`${path}/${workers.path}`, { method: "GET" });

        this.check = (id) =>
            api<TaskDto>(`${path}/${id}/${check.path}`, { method: "POST" });

        this.probe = (id) =>
            api<TaskProbeDto>(`${path}/${id}/${probe.path}`, {
                method: "POST",
            });

        this.skip = (id, index) =>
            api<TaskDto>(`${path}/${id}/${skip.path}`, {
                method: "POST",
                body: JSON.stringify({ index }),
                headers: JSON_HEADERS,
            });
    }
}
