"use client";

import { useSyncExternalStore } from "react";

/** Какие завершённые генерации убраны из плашки «Генерация» («Очистить») — в этом браузере */
const KEY = "ai.dismissedGenerations";
/** Держим только последние — список не растёт бесконечно */
const MAX = 200;

const listeners = new Set<() => void>();
let cache: string | null = null;

function read(): string {
    if (cache !== null) return cache;
    try {
        cache = localStorage.getItem(KEY) ?? "[]";
    } catch {
        cache = "[]";
    }
    return cache;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** Id убранных генераций (строка JSON — стабильный снимок для useSyncExternalStore) */
export function useDismissedGenerations(): Set<string> {
    const raw = useSyncExternalStore(subscribe, read, () => "[]");
    try {
        return new Set(JSON.parse(raw) as string[]);
    } catch {
        return new Set();
    }
}

export function dismissGenerations(ids: string[]): void {
    if (ids.length === 0) return;
    let list: string[];
    try {
        list = JSON.parse(read()) as string[];
    } catch {
        list = [];
    }
    const next = [...new Set([...list, ...ids])].slice(-MAX);
    cache = JSON.stringify(next);
    try {
        localStorage.setItem(KEY, cache);
    } catch {
        /* приватный режим / нет места — живём без сохранения */
    }
    listeners.forEach((l) => l());
}
