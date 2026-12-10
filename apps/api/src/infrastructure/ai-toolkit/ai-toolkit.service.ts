import { Injectable, Logger } from "@nestjs/common";
import { env } from "@/config";
import {
    AITOOLKIT_DOWNLOAD_TIMEOUT_MS,
    AITOOLKIT_ERROR_BODY_MAX,
    AITOOLKIT_PROBE_TIMEOUT_MS,
    AITOOLKIT_REQUEST_TIMEOUT_MS,
    AITOOLKIT_UPLOAD_TIMEOUT_MS,
} from "@/infrastructure/ai-toolkit/ai-toolkit.config";
import {
    AiToolkitError,
    AiToolkitUnavailableError,
} from "@/infrastructure/ai-toolkit/ai-toolkit.error";
import {
    AiToolkitFile,
    AiToolkitJob,
    AiToolkitJobConfig,
    AiToolkitSettings,
    AiToolkitUploadFile,
} from "@/infrastructure/ai-toolkit/ai-toolkit.types";

interface RequestOptions {
    method?: "GET" | "POST";
    body?: unknown;
    signal?: AbortSignal;
    timeoutMs?: number;
}

/**
 * «Провод» к AI-Toolkit (программа обучения LoRA) через его HTTP API — так же, как ComfyUI:
 * загрузить набор, создать и запустить задачу, узнать прогресс, остановить, забрать файлы.
 * Ничего не знает о персонах и наборах. Адрес — AITOOLKIT_URL (dev: 127.0.0.1:8675).
 * Обучение идёт в очереди самого AI-Toolkit; мы только опрашиваем его состояние.
 */
@Injectable()
export class AiToolkitService {
    private readonly logger = new Logger(AiToolkitService.name);
    readonly baseUrl = env.AITOOLKIT_URL.replace(/\/+$/, "");

    /** Папки и задачи в работе — бросает AiToolkitError, если не отвечает */
    async ping(): Promise<{
        settings: AiToolkitSettings;
        activeJobs: AiToolkitJob[];
    }> {
        const [settings, active] = await Promise.all([
            this.getSettings(AITOOLKIT_PROBE_TIMEOUT_MS),
            this.request<{ jobs?: AiToolkitJob[] }>(
                "/api/jobs?only_active=true",
                { timeoutMs: AITOOLKIT_PROBE_TIMEOUT_MS },
            ),
        ]);
        return { settings, activeJobs: active.jobs ?? [] };
    }

    /** Жив ли AI-Toolkit (быстро, без исключений) */
    async isOnline(): Promise<boolean> {
        try {
            await this.getSettings(AITOOLKIT_PROBE_TIMEOUT_MS);
            return true;
        } catch {
            return false;
        }
    }

    /** Папки результатов и наборов на машине с AI-Toolkit */
    getSettings(
        timeoutMs = AITOOLKIT_REQUEST_TIMEOUT_MS,
    ): Promise<AiToolkitSettings> {
        return this.request<AiToolkitSettings>("/api/settings", { timeoutMs });
    }

    /**
     * Загрузить набор: файлы попадают в {DATASETS_FOLDER}/{name}. Подписи — .txt с тем же именем,
     * что у фото (так их читает AI-Toolkit). Имена — только [a-zA-Z0-9.-], иначе он их переименует.
     * Возвращает абсолютный путь папки набора (для конфига обучения).
     */
    async uploadDataset(
        name: string,
        files: AiToolkitUploadFile[],
        signal?: AbortSignal,
    ): Promise<string> {
        const form = new FormData();
        form.append("datasetName", name);
        for (const file of files) {
            form.append(
                "files",
                new Blob([new Uint8Array(file.data)], {
                    type: file.mimeType ?? "application/octet-stream",
                }),
                file.name,
            );
        }
        await this.fetch("/api/datasets/upload", {
            method: "POST",
            rawBody: form,
            signal,
            timeoutMs: AITOOLKIT_UPLOAD_TIMEOUT_MS,
        });
        const settings = await this.getSettings();
        return joinPath(settings.DATASETS_FOLDER, name);
    }

    /**
     * Создать задачу обучения (ещё не запущена). name — уникальный (409, если занят):
     * по нему папка результатов. jobRef — своя метка (id нашей задачи).
     */
    createJob(input: {
        name: string;
        config: AiToolkitJobConfig;
        jobRef?: string;
        signal?: AbortSignal;
    }): Promise<AiToolkitJob> {
        return this.request<AiToolkitJob>("/api/jobs", {
            method: "POST",
            // gpu_ids: на Mac AI-Toolkit сам подставит «mps»
            body: {
                name: input.name,
                gpu_ids: "0",
                job_config: input.config,
                job_ref: input.jobRef,
                job_type: "train",
            },
            signal: input.signal,
        });
    }

    /** Поставить задачу в очередь и убедиться, что очередь крутится */
    async startJob(id: string, signal?: AbortSignal): Promise<void> {
        const job = await this.request<AiToolkitJob>(
            `/api/jobs/${encodeURIComponent(id)}/start`,
            { signal },
        );
        await this.startQueue(job.gpu_ids, signal);
    }

    /** Задача по id; null — такой нет (удалили) */
    async getJob(
        id: string,
        signal?: AbortSignal,
    ): Promise<AiToolkitJob | null> {
        const job = await this.request<AiToolkitJob | null>(
            `/api/jobs?id=${encodeURIComponent(id)}`,
            { signal },
        );
        return job && typeof job === "object" && "id" in job ? job : null;
    }

    /** Последняя задача с нашей меткой (id нашей задачи); null — нет */
    async findJobByRef(
        jobRef: string,
        signal?: AbortSignal,
    ): Promise<AiToolkitJob | null> {
        const job = await this.request<AiToolkitJob | null>(
            `/api/jobs?job_ref=${encodeURIComponent(jobRef)}`,
            { signal },
        );
        return job && typeof job === "object" && "id" in job ? job : null;
    }

    /** Остановить (мягко — AI-Toolkit сохраняет последний чекпоинт) */
    async stopJob(id: string, signal?: AbortSignal): Promise<void> {
        await this.request(`/api/jobs/${encodeURIComponent(id)}/stop`, {
            signal,
        });
    }

    /**
     * Снять с очереди / пометить остановленной без процесса. Для задачи «в очереди»
     * обычный stop статус не меняет — очередь потом сама её запустит; этот — меняет
     */
    async markStopped(id: string, signal?: AbortSignal): Promise<void> {
        await this.request(`/api/jobs/${encodeURIComponent(id)}/mark_stopped`, {
            signal,
        });
    }

    /** Принудительно: убить процесс обучения (не ответил на мягкую остановку) и пометить остановленной */
    async killJob(id: string, signal?: AbortSignal): Promise<void> {
        await this.request(`/api/jobs/${encodeURIComponent(id)}/kill`, {
            signal,
        });
    }

    /** Задачи в работе (в очереди, учатся, останавливаются) — одним запросом */
    async listActiveJobs(signal?: AbortSignal): Promise<AiToolkitJob[]> {
        const active = await this.request<{ jobs?: AiToolkitJob[] }>(
            "/api/jobs?only_active=true",
            { signal },
        );
        return active.jobs ?? [];
    }

    /** Запустить очередь GPU задачи (если стоит) — задача «в очереди» тогда дойдёт до запуска */
    async startQueue(gpuIds: string, signal?: AbortSignal): Promise<void> {
        await this.request(`/api/queue/${encodeURIComponent(gpuIds)}/start`, {
            signal,
        });
    }

    /** Удалить задачу вместе с папкой результатов */
    async deleteJob(id: string, signal?: AbortSignal): Promise<void> {
        await this.request(`/api/jobs/${encodeURIComponent(id)}/delete`, {
            signal,
        });
    }

    /** Файлы LoRA задачи: итоговый и чекпоинты (.safetensors), по имени */
    async listFiles(
        id: string,
        signal?: AbortSignal,
    ): Promise<AiToolkitFile[]> {
        const res = await this.request<{ files?: AiToolkitFile[] }>(
            `/api/jobs/${encodeURIComponent(id)}/files`,
            { signal },
        );
        return (res.files ?? []).filter((f) => f.path.endsWith(".safetensors"));
    }

    /** Тестовые фото задачи (абсолютные пути), по имени */
    async listSamples(id: string, signal?: AbortSignal): Promise<string[]> {
        const res = await this.request<{ samples?: string[] }>(
            `/api/jobs/${encodeURIComponent(id)}/samples`,
            { signal },
        );
        return res.samples ?? [];
    }

    /** Хвост лога задачи (для errorData при ошибке обучения); не вышло — пусто */
    async getLogTail(id: string, maxChars: number): Promise<string> {
        try {
            const res = await this.request<{ log?: string }>(
                `/api/jobs/${encodeURIComponent(id)}/log`,
            );
            return (res.log ?? "").slice(-maxChars);
        } catch {
            return "";
        }
    }

    /** Скачать файл из папок AI-Toolkit (тестовое фото, LoRA) */
    async download(filePath: string, signal?: AbortSignal): Promise<Buffer> {
        const res = await this.fetch(
            `/api/files/${encodeURIComponent(filePath)}`,
            { signal, timeoutMs: AITOOLKIT_DOWNLOAD_TIMEOUT_MS },
        );
        return Buffer.from(await res.arrayBuffer());
    }

    private async request<T>(
        path: string,
        options: RequestOptions = {},
    ): Promise<T> {
        const res = await this.fetch(path, {
            ...options,
            rawBody:
                options.body === undefined
                    ? undefined
                    : JSON.stringify(options.body),
            json: options.body !== undefined,
        });
        const text = await res.text();
        if (!text) return {} as T;
        try {
            return JSON.parse(text) as T;
        } catch {
            return { text } as T;
        }
    }

    private async fetch(
        path: string,
        {
            method = "GET",
            rawBody,
            json,
            signal,
            timeoutMs = AITOOLKIT_REQUEST_TIMEOUT_MS,
        }: Omit<RequestOptions, "body"> & {
            rawBody?: string | FormData;
            json?: boolean;
        },
    ): Promise<Response> {
        const url = `${this.baseUrl}${path}`;
        const timeout = AbortSignal.timeout(timeoutMs);
        const headers: Record<string, string> = {};
        if (json) headers["Content-Type"] = "application/json";
        if (env.AITOOLKIT_TOKEN) {
            headers.Authorization = `Bearer ${env.AITOOLKIT_TOKEN}`;
        }
        let res: Response;
        try {
            res = await fetch(url, {
                method,
                body: rawBody,
                headers,
                signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
            });
        } catch (error) {
            if (signal?.aborted) throw error;
            throw new AiToolkitUnavailableError(
                timeout.aborted
                    ? `AI-Toolkit did not respond in ${timeoutMs} ms: ${method} ${path}`
                    : `AI-Toolkit is not reachable: ${method} ${url}`,
                { url, method, timedOut: timeout.aborted },
                { cause: error },
            );
        }
        if (!res.ok) {
            const text = await res.text().catch(() => "");
            let body: unknown = text.slice(0, AITOOLKIT_ERROR_BODY_MAX);
            try {
                body = JSON.parse(text);
            } catch {
                /* текст как есть */
            }
            this.logger.warn(`AI-Toolkit ${method} ${path} → ${res.status}`);
            throw new AiToolkitError(
                `AI-Toolkit ${method} ${path} → ${res.status}`,
                { url, method, body },
                res.status,
            );
        }
        return res;
    }
}

/** Путь на машине с AI-Toolkit (там может быть и Windows — берём его разделитель) */
const joinPath = (folder: string, name: string): string => {
    const sep = folder.includes("\\") && !folder.includes("/") ? "\\" : "/";
    return `${folder.replace(/[\\/]+$/, "")}${sep}${name}`;
};
