"use client";

import { useQuery } from "@tanstack/react-query";
import { datasetKeys } from "@/lib/tanstack/keys";
import DatasetService from "@/services/persona/dataset.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";

const service = new DatasetService($apiAdminClient);

/** Наборы персоны (для боковой панели); enabled = false — не грузить (персоны ещё нет) */
export function useDatasets(personaId: string, enabled = true) {
    return useQuery({
        queryKey: datasetKeys.list(personaId),
        queryFn: () => service.getAll(personaId).then((r) => r.data),
        enabled: enabled && !!personaId,
    });
}

/** Набор со всеми фото */
export function useDataset(personaId: string, id: string | null) {
    return useQuery({
        queryKey: datasetKeys.detail(personaId, id ?? ""),
        queryFn: () => service.get(personaId, id!).then((r) => r.data),
        enabled: !!id,
        retry: false,
    });
}
