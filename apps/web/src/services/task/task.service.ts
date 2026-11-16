import { PagedResult, TaskDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import { DemoTaskParamsInput } from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";
import { TaskParams } from "@/lib/tanstack/listDefaults";
import { toSearchParams } from "@/utils/toSearchParams";

const { path } = FULL_PATH_ENDPOINT.tasks;
const { activeCount, events, cancel, retry, demo } = ENDPOINT.tasks;

const JSON_HEADERS = { "Content-Type": "application/json" };

/** Путь SSE-потока задач (относительно API) — для EventSource */
export const TASK_EVENTS_PATH = `${path}/${events.path}`;

export default class TaskService {
    getAll: (params: TaskParams) => FetchCustomReturn<PagedResult<TaskDto>>;
    get: (id: string) => FetchCustomReturn<TaskDto>;
    activeCount: () => FetchCustomReturn<{ count: number }>;
    cancel: (id: string) => FetchCustomReturn<TaskDto>;
    retry: (id: string) => FetchCustomReturn<TaskDto>;
    runDemo: (body: DemoTaskParamsInput) => FetchCustomReturn<TaskDto>;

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

        this.runDemo = (body) =>
            api<TaskDto>(`${path}/${demo.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });
    }
}
