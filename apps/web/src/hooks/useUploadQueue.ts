"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as uuid from "uuid";
import { UploadItem, UploadStatus } from "@/components/features/Uploader/types";

const isFinished = (s: UploadStatus) =>
    s === "done" || s === "error" || s === "cancelled";

export interface UploadQueueOptions<TResult> {
    /** Загрузка одного файла; signal — для отмены, onProgress — 0..1 */
    upload: (
        file: File,
        ctx: {
            signal: AbortSignal;
            onProgress: (loaded: number, total: number) => void;
        },
    ) => Promise<TResult>;
    /** Сколько файлов грузится одновременно */
    concurrency?: number;
    onSuccess?: (result: TResult, item: UploadItem) => void;
    /** Ошибка (не отмена) */
    onError?: (error: unknown, item: UploadItem) => void;
    /** Отличить отмену от ошибки */
    isCancel?: (error: unknown) => boolean;
    /** Текст ошибки для строки файла в очереди */
    getErrorMessage?: (error: unknown) => string;
}

/**
 * Очередь загрузки файлов: прогресс, сглаженная скорость, отмена, лимит одновременных.
 * Логика вынесена из BlogImageUploader, разметку даёт вызывающий
 * (DropZone / UploadTrigger / UploadQueue из features/Uploader).
 */
export function useUploadQueue<TResult>({
    upload,
    concurrency = 3,
    onSuccess,
    onError,
    isCancel,
    getErrorMessage,
}: UploadQueueOptions<TResult>) {
    const [uploads, setUploads] = useState<UploadItem[]>([]);
    const abortRefs = useRef<Record<string, AbortController>>({});
    const speeds = useRef<Record<string, number>>({});
    const pending = useRef<UploadItem[]>([]);
    const running = useRef(0);
    // Актуальные колбэки без пересоздания pump (обновляются после рендера)
    const handlers = useRef({
        upload,
        onSuccess,
        onError,
        isCancel,
        getErrorMessage,
    });
    useEffect(() => {
        handlers.current = {
            upload,
            onSuccess,
            onError,
            isCancel,
            getErrorMessage,
        };
    });
    // pump вызывает сам себя после каждой загрузки — через ref
    const pumpRef = useRef<() => void>(() => {});

    const patch = useCallback((id: string, data: Partial<UploadItem>) => {
        setUploads((prev) =>
            prev.map((u) => (u.id === id ? { ...u, ...data } : u)),
        );
    }, []);

    const runOne = useCallback(
        async (item: UploadItem) => {
            const controller = abortRefs.current[item.id];
            if (!controller || controller.signal.aborted) {
                patch(item.id, { status: "cancelled" });
                return;
            }
            patch(item.id, { status: "uploading" });
            let lastLoaded = 0;
            let lastTime = Date.now();

            try {
                const result = await handlers.current.upload(item.file, {
                    signal: controller.signal,
                    onProgress: (loaded, total) => {
                        const now = Date.now();
                        const dt = (now - lastTime) / 1000;
                        if (dt > 0.1) {
                            const instant = (loaded - lastLoaded) / dt;
                            const prev = speeds.current[item.id] ?? instant;
                            speeds.current[item.id] =
                                0.3 * instant + 0.7 * prev;
                            lastLoaded = loaded;
                            lastTime = now;
                        }
                        patch(item.id, {
                            progress:
                                total > 0
                                    ? Math.min(
                                          Math.round((loaded / total) * 100),
                                          100,
                                      )
                                    : 0,
                            speed: speeds.current[item.id] ?? 0,
                        });
                    },
                });
                patch(item.id, { status: "done", progress: 100, speed: 0 });
                handlers.current.onSuccess?.(result, item);
            } catch (error) {
                const cancelled =
                    controller.signal.aborted ||
                    handlers.current.isCancel?.(error);
                patch(item.id, {
                    status: cancelled ? "cancelled" : "error",
                    speed: 0,
                    error: cancelled
                        ? undefined
                        : handlers.current.getErrorMessage?.(error),
                });
                if (!cancelled) handlers.current.onError?.(error, item);
            } finally {
                delete abortRefs.current[item.id];
                delete speeds.current[item.id];
            }
        },
        [patch],
    );

    const pump = useCallback(() => {
        while (running.current < concurrency && pending.current.length > 0) {
            const next = pending.current.shift()!;
            running.current += 1;
            void runOne(next).finally(() => {
                running.current -= 1;
                pumpRef.current();
            });
        }
    }, [concurrency, runOne]);

    useEffect(() => {
        pumpRef.current = pump;
    }, [pump]);

    /** Добавить файлы; rejected — уже отклонённые проверкой (покажутся как ошибка с причиной) */
    const add = useCallback(
        (files: File[], rejected: { file: File; error?: string }[] = []) => {
            const make = (
                file: File,
                status: UploadStatus,
                error?: string,
            ): UploadItem => ({
                id: uuid.v4(),
                file,
                status,
                progress: 0,
                speed: 0,
                error,
            });
            const items = files.map((f) => make(f, "waiting"));
            const errors = rejected.map((r) => make(r.file, "error", r.error));
            if (items.length + errors.length === 0) return;

            items.forEach(
                (i) => (abortRefs.current[i.id] = new AbortController()),
            );
            setUploads((prev) => [...items, ...errors, ...prev]);
            pending.current.push(...items);
            pump();
        },
        [pump],
    );

    const cancel = useCallback(
        (id: string) => abortRefs.current[id]?.abort(),
        [],
    );
    const cancelAll = useCallback(
        () => Object.values(abortRefs.current).forEach((c) => c.abort()),
        [],
    );
    const remove = useCallback(
        (id: string) => setUploads((prev) => prev.filter((u) => u.id !== id)),
        [],
    );
    const clearFinished = useCallback(
        () => setUploads((prev) => prev.filter((u) => !isFinished(u.status))),
        [],
    );

    const stats = useMemo(() => {
        const active = uploads.filter((u) => u.status === "uploading");
        const waiting = uploads.filter((u) => u.status === "waiting").length;
        return {
            total: uploads.length,
            done: uploads.filter((u) => u.status === "done").length,
            errors: uploads.filter((u) => u.status === "error").length,
            activeCount: active.length,
            waiting,
            busy: active.length > 0 || waiting > 0,
            cancellableCount: active.length + waiting,
            hasFinished: uploads.some((u) => isFinished(u.status)),
            avgProgress: active.length
                ? Math.round(
                      active.reduce((s, u) => s + u.progress, 0) /
                          active.length,
                  )
                : 0,
        };
    }, [uploads]);

    return { uploads, stats, add, cancel, cancelAll, remove, clearFinished };
}
