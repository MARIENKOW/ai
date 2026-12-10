"use client";

import { useSyncExternalStore } from "react";
import { DatasetImageDto } from "@myorg/shared/dto";

/** Как показывать фото набора — в этом браузере: как в наборе (сначала старые) или наоборот */
export const PHOTO_SORTS = ["oldest", "newest"] as const;
export type PhotoSort = (typeof PHOTO_SORTS)[number];

const KEY = "ai.datasetPhotoSort";

const listeners = new Set<() => void>();
let cache: PhotoSort | null = null;

function read(): PhotoSort {
    if (cache !== null) return cache;
    try {
        const saved = localStorage.getItem(KEY);
        cache = PHOTO_SORTS.includes(saved as PhotoSort)
            ? (saved as PhotoSort)
            : "oldest";
    } catch {
        cache = "oldest";
    }
    return cache;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function usePhotoSort(): PhotoSort {
    return useSyncExternalStore(subscribe, read, () => "oldest");
}

export function setPhotoSort(sort: PhotoSort): void {
    cache = sort;
    try {
        localStorage.setItem(KEY, sort);
    } catch {
        /* приватный режим / нет места — живём без сохранения */
    }
    listeners.forEach((l) => l());
}

/** «Сначала новые» — порядок набора наоборот */
export function sortImages(
    images: DatasetImageDto[],
    sort: PhotoSort,
): DatasetImageDto[] {
    return sort === "newest" ? [...images].reverse() : images;
}
