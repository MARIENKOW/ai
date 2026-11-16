"use client";

import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";

/** Имя набора для показа: у «Запаса» — из переводов */
export function useDatasetName() {
    const t = useTranslations();
    return (d: Pick<PersonaDatasetDto, "kind" | "name">) =>
        d.kind === "RESERVE"
            ? t("pages.admin.personas.photos.reserve.name")
            : d.name;
}

/** id droppable-цели набора в боковой панели */
export const datasetDropId = (id: string) => `dataset:${id}`;
export const parseDatasetDropId = (id: string | number | undefined | null) =>
    typeof id === "string" && id.startsWith("dataset:") ? id.slice(8) : null;
