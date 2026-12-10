"use client";

import { useSyncExternalStore } from "react";

/** Свёрнута ли боковая панель — в этом браузере, своя запись у каждой панели (key) */
const listeners = new Set<() => void>();
const cache = new Map<string, boolean>();

function read(key: string): boolean {
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    let value = false;
    try {
        value = localStorage.getItem(key) === "1";
    } catch {
        /* приватный режим — развёрнута */
    }
    cache.set(key, value);
    return value;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** На сервере — развёрнута; в браузере — как сохранили */
export function useSidebarCollapsed(key: string): boolean {
    return useSyncExternalStore(
        subscribe,
        () => read(key),
        () => false,
    );
}

export function setSidebarCollapsed(key: string, collapsed: boolean): void {
    cache.set(key, collapsed);
    try {
        localStorage.setItem(key, collapsed ? "1" : "0");
    } catch {
        /* приватный режим / нет места — живём без сохранения */
    }
    listeners.forEach((l) => l());
}
