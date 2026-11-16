"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void) {
    listeners.add(listener);
    timer ??= setInterval(() => listeners.forEach((l) => l()), 1000);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && timer) {
            clearInterval(timer);
            timer = null;
        }
    };
}

const snapshot = () => Math.floor(Date.now() / 1000) * 1000;

/**
 * Текущее время с шагом в секунду — для обратного отсчёта («осталось ≈ 1:20»).
 * Один общий таймер на всех подписчиков; на сервере — 0.
 */
export function useNow(): number {
    return useSyncExternalStore(subscribe, snapshot, () => 0);
}
