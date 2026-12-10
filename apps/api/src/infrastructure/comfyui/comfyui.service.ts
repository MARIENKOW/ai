import { randomUUID } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
import { env } from "@/config";
import {
    COMFYUI_DOWNLOAD_TIMEOUT_MS,
    COMFYUI_LOST_CHECKS,
    COMFYUI_LOST_RESUBMITS,
    COMFYUI_PROBE_TIMEOUT_MS,
    COMFYUI_OUTPUT_PROBE_MAX,
    COMFYUI_RECONNECT_FAST_MS,
    COMFYUI_RECONNECT_FAST_TRIES,
    COMFYUI_RECONNECT_SLOW_MS,
    COMFYUI_HISTORY_POLL_MS,
    COMFYUI_HISTORY_WAIT_MS,
    COMFYUI_ERROR_BODY_MAX,
    COMFYUI_POLL_INTERVAL_MS,
    COMFYUI_REQUEST_TIMEOUT_MS,
    COMFYUI_WS_CONNECT_TIMEOUT_MS,
} from "@/infrastructure/comfyui/comfyui.config";
import {
    ComfyUiError,
    ComfyUiInterruptedError,
    ComfyUiLostError,
    ComfyUiUnavailableError,
} from "@/infrastructure/comfyui/comfyui.error";
import {
    ComfyHistoryEntry,
    ComfyImageRef,
    ComfyPromptResponse,
    ComfyQueue,
    ComfyRunOptions,
    ComfyRunResult,
    ComfySystemStats,
    ComfyUploadResponse,
    ComfyWorkflow,
} from "@/infrastructure/comfyui/comfyui.types";

interface RequestOptions {
    method?: "GET" | "POST";
    body?: unknown;
    signal?: AbortSignal;
    timeoutMs?: number;
}

type WsMessage = { type?: string; data?: Record<string, unknown> };

/** Текст ошибки выполнения из сообщения ComfyUI */
const errorText = (value: unknown): string =>
    typeof value === "string" && value.trim()
        ? value.trim()
        : "execution error";

/**
 * «Провод» к ComfyUI: проверка связи, запуск воркфлоу с живым прогрессом (WebSocket),
 * отмена, скачивание и загрузка картинок. Ничего не знает о персонах и наборах.
 * Адрес — COMFYUI_URL (dev: 127.0.0.1:8188, Docker: host.docker.internal, прод: RunPod).
 */
/** Файл в папке моделей ComfyUI: имя (как в нодах), путь на диске и размер (если отдал) */
export interface ComfyModelFile {
    name: string;
    path: string | null;
    size: number | null;
}

/** Папка + имя файла (может быть с подпапкой) — с разделителем, как в пути папки */
const joinDiskPath = (base: string, name: string): string => {
    const sep = base.includes("\\") ? "\\" : "/";
    return `${base.replace(/[\\/]+$/, "")}${sep}${name.replace(/[\\/]/g, sep)}`;
};

@Injectable()
export class ComfyUiService {
    private readonly logger = new Logger(ComfyUiService.name);
    readonly baseUrl = env.COMFYUI_URL.replace(/\/+$/, "");

    /** Статус и очередь — бросает ComfyUiError, если не отвечает */
    async ping(): Promise<{ stats: ComfySystemStats; queue: ComfyQueue }> {
        const [stats, queue] = await Promise.all([
            this.request<ComfySystemStats>("/system_stats"),
            this.request<ComfyQueue>("/queue"),
        ]);
        return { stats, queue };
    }

    /**
     * Файлы в папке моделей ComfyUI (GET /models/{folder}: diffusion_models, text_encoders, vae).
     * Бросает ComfyUiError, если не отвечает
     */
    async listModels(folder: string): Promise<string[]> {
        const list = await this.request<unknown>(
            `/models/${encodeURIComponent(folder)}`,
            { timeoutMs: COMFYUI_PROBE_TIMEOUT_MS },
        );
        return Array.isArray(list)
            ? list.filter((name): name is string => typeof name === "string")
            : [];
    }

    /**
     * Файлы в папке моделей с настоящим путём на диске и размером (ComfyUI /experiment/models:
     * папки по типам + у файла pathIndex). Нет этих ручек (старый ComfyUI) — только имена.
     * Бросает ComfyUiError, если ComfyUI не отвечает
     */
    async listModelFiles(folder: string): Promise<ComfyModelFile[]> {
        try {
            const [folders, list] = await Promise.all([
                this.modelFolders(),
                this.request<unknown>(
                    `/experiment/models/${encodeURIComponent(folder)}`,
                    { timeoutMs: COMFYUI_PROBE_TIMEOUT_MS },
                ),
            ]);
            if (Array.isArray(list)) {
                const bases = folders.get(folder) ?? [];
                const seen = new Set<string>();
                const files: ComfyModelFile[] = [];
                for (const item of list as Record<string, unknown>[]) {
                    const name = item?.name;
                    if (typeof name !== "string" || seen.has(name)) continue;
                    // Одно имя в нескольких папках — ComfyUI берёт первую
                    seen.add(name);
                    const base =
                        typeof item.pathIndex === "number"
                            ? bases[item.pathIndex]
                            : undefined;
                    files.push({
                        name,
                        path: base ? joinDiskPath(base, name) : null,
                        size: typeof item.size === "number" ? item.size : null,
                    });
                }
                return files;
            }
        } catch {
            // Ниже — обычный список (он же скажет, если ComfyUI не отвечает)
        }
        const names = await this.listModels(folder);
        return names.map((name) => ({ name, path: null, size: null }));
    }

    private foldersCache: {
        at: number;
        folders: Map<string, string[]>;
    } | null = null;

    /** Папки на диске по типам моделей (/experiment/models; кэш на минуту) */
    private async modelFolders(): Promise<Map<string, string[]>> {
        if (this.foldersCache && Date.now() - this.foldersCache.at < 60_000) {
            return this.foldersCache.folders;
        }
        const list = await this.request<unknown>("/experiment/models", {
            timeoutMs: COMFYUI_PROBE_TIMEOUT_MS,
        });
        const folders = new Map<string, string[]>();
        if (Array.isArray(list)) {
            for (const item of list as Record<string, unknown>[]) {
                if (
                    typeof item?.name === "string" &&
                    Array.isArray(item.folders)
                ) {
                    folders.set(
                        item.name,
                        item.folders.filter(
                            (f): f is string => typeof f === "string",
                        ),
                    );
                }
            }
        }
        this.foldersCache = { at: Date.now(), folders };
        return folders;
    }

    private nodeTypesCache: { at: number; types: Set<string> } | null = null;

    /**
     * Какие типы нод установлены в ComfyUI (/object_info; кэш на минуту — ответ большой).
     * Не ответил — null (проверить нельзя, запуск сам скажет)
     */
    async nodeTypes(): Promise<Set<string> | null> {
        if (
            this.nodeTypesCache &&
            Date.now() - this.nodeTypesCache.at < 60_000
        ) {
            return this.nodeTypesCache.types;
        }
        try {
            const info = await this.request<Record<string, unknown>>(
                "/object_info",
                { timeoutMs: COMFYUI_PROBE_TIMEOUT_MS * 3 },
            );
            const types = new Set(Object.keys(info ?? {}));
            this.nodeTypesCache = { at: Date.now(), types };
            return types;
        } catch {
            return null;
        }
    }

    /** Жив ли ComfyUI (быстро, без исключений) */
    async isOnline(): Promise<boolean> {
        try {
            await this.request("/system_stats", {
                timeoutMs: COMFYUI_PROBE_TIMEOUT_MS,
            });
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Дождаться ComfyUI: отвечает — сразу; нет — попытки переподключения по таймеру,
     * после последней — ComfyUiUnavailableError. Для начала задачи (ComfyUI ещё не запущен).
     */
    async ensureOnline(options: ComfyRunOptions = {}): Promise<void> {
        options.signal?.throwIfAborted();
        if (await this.isOnline()) return;
        await this.reconnect(options);
    }

    /**
     * Выполнить воркфлоу и дождаться результата. Прогресс — через WebSocket;
     * если он недоступен или оборвался — опрос /history. Отмена — через signal.
     */
    async run(
        workflow: ComfyWorkflow,
        options: ComfyRunOptions = {},
    ): Promise<ComfyRunResult> {
        // ComfyUI перезапустили посреди работы — задание пропало: если картинка успела
        // сохраниться под нашим именем — берём её, иначе отправляем задание ещё раз
        for (let attempt = 0; ; attempt++) {
            try {
                return await this.runOnce(workflow, options);
            } catch (error) {
                if (!(error instanceof ComfyUiLostError)) throw error;
                const found = await this.findOutputWait(options);
                if (found) return found;
                if (attempt < COMFYUI_LOST_RESUBMITS) {
                    this.logger.warn(
                        `Prompt lost (ComfyUI restarted) — resubmitting`,
                    );
                    continue;
                }
                throw error;
            }
        }
    }

    private async runOnce(
        workflow: ComfyWorkflow,
        options: ComfyRunOptions,
    ): Promise<ComfyRunResult> {
        const { signal } = options;
        signal?.throwIfAborted();

        const clientId = randomUUID();
        // Свой id задания — сохраняется до отправки (см. beforeSubmit)
        const ownPromptId = randomUUID();
        await options.beforeSubmit?.(ownPromptId);
        let ws = await this.connect(clientId);

        let promptId: string;
        try {
            const res = await this.submit(
                workflow,
                clientId,
                ownPromptId,
                options,
                () => {
                    ws?.close();
                    return this.connect(clientId).then((next) => (ws = next));
                },
            );
            if (!res.prompt_id) {
                throw new ComfyUiError("ComfyUI did not return prompt_id", {
                    response: res,
                });
            }
            promptId = res.prompt_id;
            options.onQueued?.(promptId);
        } catch (error) {
            ws?.close();
            throw error;
        }

        try {
            await this.waitDone(promptId, ws, options);
        } finally {
            ws?.close();
        }

        const entry = await this.withEngine(
            () => this.waitHistory(promptId, signal),
            options,
        );
        return {
            promptId,
            images: this.collectImages(entry),
            texts: this.collectTexts(entry),
        };
    }

    /**
     * Отправить задание. ComfyUI не отвечает (соединение отклонено) — ждём его бесконечно
     * (проверяя сами) и отправляем снова. Таймаут ответа — задание могло дойти: не дублируем,
     * считаем отправленным с нашим id (дальше история скажет: есть / пропало → отправим снова)
     */
    private async submit(
        workflow: ComfyWorkflow,
        clientId: string,
        promptId: string,
        options: ComfyRunOptions,
        reopen: () => Promise<unknown>,
    ): Promise<ComfyPromptResponse> {
        for (;;) {
            try {
                return await this.request<ComfyPromptResponse>("/prompt", {
                    method: "POST",
                    body: {
                        prompt: workflow,
                        client_id: clientId,
                        prompt_id: promptId,
                    },
                    signal: options.signal,
                });
            } catch (error) {
                if (!(error instanceof ComfyUiUnavailableError)) throw error;
                if (error.details?.timedOut) {
                    return { prompt_id: promptId } as ComfyPromptResponse;
                }
                await this.reconnect(options, error);
                await reopen();
            }
        }
    }

    /**
     * Дождаться уже отправленного задания (после перезапуска API): готово — забрать картинки,
     * ещё идёт — ждать через историю (без пошагового прогресса), пропало — ComfyUiLostError.
     */
    async resume(
        promptId: string,
        options: ComfyRunOptions = {},
    ): Promise<ComfyRunResult> {
        options.signal?.throwIfAborted();
        try {
            await this.waitDone(promptId, null, options);
        } catch (error) {
            // ComfyUI забыл задание (перезапускали) — может, картинка уже сохранена под нашим именем
            if (error instanceof ComfyUiLostError) {
                const found = await this.findOutputWait(options);
                if (found) return found;
            }
            throw error;
        }
        const entry = await this.withEngine(
            () => this.waitHistory(promptId, options.signal),
            options,
        );
        return {
            promptId,
            images: this.collectImages(entry),
            texts: this.collectTexts(entry),
        };
    }

    /**
     * Скачать готовую картинку. ComfyUI пропал посреди скачивания — это не ошибка картинки,
     * а обрыв: ждём его (бесконечно, проверяя сами) и скачиваем снова
     */
    downloadImageWait(
        ref: Pick<ComfyImageRef, "filename" | "subfolder" | "type">,
        options: ComfyRunOptions,
    ): Promise<Buffer> {
        return this.withEngine(
            () => this.downloadImage(ref, options.signal),
            options,
        );
    }

    /** Действие с ComfyUI; не отвечает — ждём его (reconnect) и повторяем */
    private async withEngine<T>(
        fn: () => Promise<T>,
        options: ComfyRunOptions,
    ): Promise<T> {
        for (;;) {
            try {
                return await fn();
            } catch (error) {
                if (!(error instanceof ComfyUiUnavailableError)) throw error;
                if (options.signal?.aborted) throw error;
                await this.reconnect(options, error);
            }
        }
    }

    /**
     * Картинка этого задания по нашему имени (options.output): SaveImage пишет
     * <prefix>_00001_.png, при повторной отправке — _00002_ и т.д.; берём последнюю.
     * Нет имени или файла — null
     */
    private async findOutputWait(
        options: ComfyRunOptions,
    ): Promise<ComfyRunResult | null> {
        const out = options.output;
        if (!out) return null;
        let last: ComfyImageRef | null = null;
        for (let n = 1; n <= COMFYUI_OUTPUT_PROBE_MAX; n++) {
            const ref: ComfyImageRef = {
                filename: `${out.prefix}_${String(n).padStart(5, "0")}_.png`,
                subfolder: out.subfolder,
                type: "output",
                nodeId: "",
            };
            const exists = await this.withEngine(async () => {
                try {
                    await this.downloadImage(ref, options.signal);
                    return true;
                } catch (error) {
                    if (
                        error instanceof ComfyUiError &&
                        !(error instanceof ComfyUiUnavailableError) &&
                        error.status === 404
                    ) {
                        return false;
                    }
                    throw error;
                }
            }, options);
            if (!exists) break;
            last = ref;
        }
        if (!last) return null;
        this.logger.log(
            `Prompt lost, but its image was found by name: ${last.subfolder}/${last.filename}`,
        );
        return { promptId: "", images: [last], texts: [] };
    }

    /** Убрать из очереди (если ждёт) и прервать (если выполняется) */
    async cancel(promptId: string): Promise<void> {
        await this.request("/queue", {
            method: "POST",
            body: { delete: [promptId] },
        });
        await this.request("/interrupt", {
            method: "POST",
            body: { prompt_id: promptId },
        });
    }

    async downloadImage(
        ref: Pick<ComfyImageRef, "filename" | "subfolder" | "type">,
        signal?: AbortSignal,
    ): Promise<Buffer> {
        const query = new URLSearchParams({
            filename: ref.filename,
            subfolder: ref.subfolder,
            type: ref.type,
        });
        const res = await this.fetch(`/view?${query.toString()}`, {
            signal,
            timeoutMs: COMFYUI_DOWNLOAD_TIMEOUT_MS,
        });
        return Buffer.from(await res.arrayBuffer());
    }

    /** Положить картинку во входную папку ComfyUI (для подписей, «Дополнить», референсов) */
    async uploadImage(
        data: Buffer,
        filename: string,
        signal?: AbortSignal,
    ): Promise<ComfyUploadResponse> {
        const form = new FormData();
        form.append("image", new Blob([new Uint8Array(data)]), filename);
        form.append("overwrite", "true");
        const res = await this.fetch("/upload/image", {
            method: "POST",
            rawBody: form,
            signal,
            timeoutMs: COMFYUI_DOWNLOAD_TIMEOUT_MS,
        });
        return (await res.json()) as ComfyUploadResponse;
    }

    // ── Ожидание результата ───────────────────────────────────────────────────

    private waitDone(
        promptId: string,
        ws: WebSocket | null,
        options: ComfyRunOptions,
    ): Promise<void> {
        const { signal, onProgress, onNode } = options;
        return new Promise<void>((resolve, reject) => {
            let finished = false;
            let polling = false;

            const finish = (error?: unknown) => {
                if (finished) return;
                finished = true;
                signal?.removeEventListener("abort", onAbort);
                if (error === undefined) resolve();
                else
                    reject(
                        error instanceof Error
                            ? error
                            : new Error("ComfyUI run failed", { cause: error }),
                    );
            };

            const onAbort = () => {
                void this.cancel(promptId).catch((e: unknown) =>
                    this.logger.warn(`Cancel failed [${promptId}]`, e),
                );
                finish(signal?.reason ?? new Error("Aborted"));
            };
            signal?.addEventListener("abort", onAbort, { once: true });

            const startPolling = () => {
                if (polling || finished) return;
                polling = true;
                void this.pollHistory(promptId, () => finished, options).then(
                    (error) => finish(error ?? undefined),
                    (error: unknown) => finish(error),
                );
            };

            if (!ws) {
                startPolling();
                return;
            }

            ws.addEventListener("message", (event) => {
                if (finished || typeof event.data !== "string") return;
                let msg: WsMessage;
                try {
                    msg = JSON.parse(event.data) as WsMessage;
                } catch {
                    return;
                }
                const data = msg.data ?? {};
                if (data.prompt_id !== promptId) return;

                switch (msg.type) {
                    case "progress":
                        onProgress?.({
                            nodeId:
                                typeof data.node === "string"
                                    ? data.node
                                    : null,
                            value: Number(data.value) || 0,
                            max: Number(data.max) || 0,
                        });
                        break;
                    case "executing":
                        if (data.node === null) finish();
                        else if (typeof data.node === "string")
                            onNode?.(data.node);
                        break;
                    case "execution_success":
                        finish();
                        break;
                    case "execution_error":
                        finish(
                            new ComfyUiError(
                                `ComfyUI: ${errorText(data.exception_message)}`,
                                data,
                            ),
                        );
                        break;
                    case "execution_interrupted":
                        finish(new ComfyUiInterruptedError(data));
                        break;
                }
            });
            // Связь оборвалась посреди работы — досматриваем через историю
            ws.addEventListener("close", startPolling);
            ws.addEventListener("error", startPolling);
        });
    }

    /** Опрос /history до завершения. Возвращает ошибку выполнения или null. */
    private async pollHistory(
        promptId: string,
        stopped: () => boolean,
        options: ComfyRunOptions,
    ): Promise<Error | null> {
        let missing = 0;
        while (!stopped()) {
            await new Promise((r) => setTimeout(r, COMFYUI_POLL_INTERVAL_MS));
            if (stopped()) return null;
            let entry: ComfyHistoryEntry | null;
            try {
                entry = await this.historyOrNull(promptId);
            } catch (error) {
                if (!(error instanceof ComfyUiUnavailableError)) {
                    return error instanceof Error ? error : null;
                }
                // ComfyUI пропал — ждём его (бесконечно, проверяя сами); отмена — через signal
                try {
                    await this.reconnect(options, error, stopped);
                } catch (failed) {
                    return failed instanceof Error ? failed : null;
                }
                continue;
            }

            const status = entry?.status;
            if (!status) {
                // Нет в истории — ищем в очереди; нет и там (дважды подряд) — задание пропало
                if (await this.isQueued(promptId)) {
                    missing = 0;
                } else if (++missing >= COMFYUI_LOST_CHECKS) {
                    return new ComfyUiLostError({ promptId });
                }
                continue;
            }
            missing = 0;
            if (status.status_str === "error") {
                const failed = status.messages?.find(
                    ([type]) => type === "execution_error",
                )?.[1];
                return new ComfyUiError(
                    `ComfyUI: ${errorText(failed?.exception_message)}`,
                    failed ?? { status },
                );
            }
            if (
                status.messages?.some(
                    ([type]) => type === "execution_interrupted",
                )
            ) {
                return new ComfyUiInterruptedError({ status });
            }
            if (status.completed || status.status_str === "success")
                return null;
        }
        return null;
    }

    /**
     * ComfyUI не отвечает: ждём бесконечно, проверяя сами — первые COMFYUI_RECONNECT_FAST_TRIES
     * раз каждые COMFYUI_RECONNECT_FAST_MS, дальше каждые COMFYUI_RECONNECT_SLOW_MS. Перед каждой
     * проверкой — onConnection({lost, since, attempt, nextAt}) для «не отвечает с … · проверка через …».
     * «Проверить сейчас» (onProbe) — внеочередная проверка: жив — продолжаем сразу.
     * Выход: ComfyUI ответил, stopped() или отмена (signal — бросает AbortError).
     */
    private async reconnect(
        { signal, onConnection, onProbe }: ComfyRunOptions,
        cause?: unknown,
        stopped?: () => boolean,
    ): Promise<void> {
        const since = Date.now();
        let restored = false;
        let wake: (() => void) | null = null;
        const unsubscribe = onProbe?.(async () => {
            const online = await this.isOnline();
            if (online) {
                restored = true;
                wake?.();
            }
            return online;
        });
        this.logger.warn(
            `ComfyUI is not responding — waiting for it (${(cause as Error | undefined)?.message ?? "no answer"})`,
        );
        try {
            for (let attempt = 1; ; attempt++) {
                const delay =
                    attempt <= COMFYUI_RECONNECT_FAST_TRIES
                        ? COMFYUI_RECONNECT_FAST_MS
                        : COMFYUI_RECONNECT_SLOW_MS;
                onConnection?.({
                    state: "lost",
                    since,
                    attempt,
                    nextAt: Date.now() + delay,
                });
                await new Promise<void>((resolve) => {
                    const done = () => {
                        clearTimeout(timer);
                        signal?.removeEventListener("abort", done);
                        wake = null;
                        resolve();
                    };
                    const timer = setTimeout(done, delay);
                    signal?.addEventListener("abort", done, { once: true });
                    wake = done;
                });
                signal?.throwIfAborted();
                if (stopped?.()) return;
                if (restored || (await this.isOnline())) {
                    this.logger.log(
                        `ComfyUI is back after ${Math.round((Date.now() - since) / 1000)} s (${restored ? "check now" : `check ${attempt}`})`,
                    );
                    onConnection?.({ state: "restored" });
                    return;
                }
            }
        } finally {
            unsubscribe?.();
        }
    }

    /** Задание в очереди ComfyUI (ждёт или выполняется); при сбое запроса — «да», не делаем выводов */
    private async isQueued(promptId: string): Promise<boolean> {
        try {
            const queue = await this.request<ComfyQueue>("/queue");
            return [
                ...(queue.queue_running ?? []),
                ...(queue.queue_pending ?? []),
            ].some((item) => Array.isArray(item) && item[1] === promptId);
        } catch {
            return true;
        }
    }

    /**
     * История выполнения. Сигнал «готово» приходит раньше, чем ComfyUI её запишет,
     * поэтому пустой ответ — не ошибка, а повод подождать (до COMFYUI_HISTORY_WAIT_MS).
     */
    private async waitHistory(
        promptId: string,
        signal?: AbortSignal,
    ): Promise<ComfyHistoryEntry> {
        const deadline = Date.now() + COMFYUI_HISTORY_WAIT_MS;
        let attempts = 0;
        for (;;) {
            signal?.throwIfAborted();
            attempts++;
            const entry = await this.historyOrNull(promptId);
            if (entry?.outputs && Object.keys(entry.outputs).length > 0) {
                return entry;
            }
            if (entry?.status?.status_str === "error") return entry;
            if (Date.now() >= deadline) {
                throw new ComfyUiError("ComfyUI history is empty for prompt", {
                    promptId,
                    attempts,
                    waitedMs: COMFYUI_HISTORY_WAIT_MS,
                    entry,
                });
            }
            await new Promise((r) => setTimeout(r, COMFYUI_HISTORY_POLL_MS));
        }
    }

    private async historyOrNull(
        promptId: string,
    ): Promise<ComfyHistoryEntry | null> {
        const all = await this.request<Record<string, ComfyHistoryEntry>>(
            `/history/${encodeURIComponent(promptId)}`,
        );
        return all[promptId] ?? null;
    }

    private collectImages(entry: ComfyHistoryEntry): ComfyImageRef[] {
        const images: ComfyImageRef[] = [];
        for (const [nodeId, output] of Object.entries(entry.outputs ?? {})) {
            for (const img of output.images ?? []) {
                // temp — превью промежуточных нод, нам нужны только сохранённые
                if (img.type && img.type !== "output") continue;
                images.push({
                    filename: img.filename,
                    subfolder: img.subfolder ?? "",
                    type: img.type ?? "output",
                    nodeId,
                });
            }
        }
        return images;
    }

    /** Текст нод-выводов по порядку нод (Preview as Text отдаёт ui.text) */
    private collectTexts(entry: ComfyHistoryEntry): string[] {
        return Object.values(entry.outputs ?? {}).flatMap((output) =>
            (output.text ?? []).filter(
                (t): t is string => typeof t === "string",
            ),
        );
    }

    // ── HTTP / WebSocket ──────────────────────────────────────────────────────

    /** WebSocket для прогресса; null — не получилось (тогда опрос истории) */
    private connect(clientId: string): Promise<WebSocket | null> {
        const url = `${this.baseUrl.replace(/^http/, "ws")}/ws?clientId=${clientId}`;
        return new Promise((resolve) => {
            let ws: WebSocket;
            try {
                ws = new WebSocket(url);
            } catch (error) {
                this.logger.warn("ComfyUI WebSocket failed", error);
                return resolve(null);
            }
            const timer = setTimeout(() => {
                ws.close();
                resolve(null);
            }, COMFYUI_WS_CONNECT_TIMEOUT_MS);
            ws.addEventListener(
                "open",
                () => {
                    clearTimeout(timer);
                    resolve(ws);
                },
                { once: true },
            );
            ws.addEventListener(
                "error",
                () => {
                    clearTimeout(timer);
                    resolve(null);
                },
                { once: true },
            );
        });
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
            timeoutMs = COMFYUI_REQUEST_TIMEOUT_MS,
        }: Omit<RequestOptions, "body"> & {
            rawBody?: string | FormData;
            json?: boolean;
        },
    ): Promise<Response> {
        const url = `${this.baseUrl}${path}`;
        const timeout = AbortSignal.timeout(timeoutMs);
        let res: Response;
        try {
            res = await fetch(url, {
                method,
                body: rawBody,
                headers: json
                    ? { "Content-Type": "application/json" }
                    : undefined,
                signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
            });
        } catch (error) {
            if (signal?.aborted) throw error;
            throw new ComfyUiUnavailableError(
                timeout.aborted
                    ? `ComfyUI did not respond in ${timeoutMs} ms: ${method} ${path}`
                    : `ComfyUI is not reachable: ${method} ${url}`,
                { url, method, timedOut: timeout.aborted },
                { cause: error },
            );
        }
        if (!res.ok) {
            const text = await res.text().catch(() => "");
            let body: unknown = text.slice(0, COMFYUI_ERROR_BODY_MAX);
            try {
                body = JSON.parse(text);
            } catch {
                /* текст как есть */
            }
            throw new ComfyUiError(
                `ComfyUI ${method} ${path} → ${res.status}`,
                { url, method, body },
                res.status,
            );
        }
        return res;
    }
}
