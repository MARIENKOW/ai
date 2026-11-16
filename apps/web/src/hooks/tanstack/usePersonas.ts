"use client";

import { useQuery } from "@tanstack/react-query";
import { personaKeys } from "@/lib/tanstack/keys";
import {
    PersonaParams,
    defaultPersonaParams,
} from "@/lib/tanstack/listDefaults";
import PersonaService from "@/services/persona/persona.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";

export { defaultPersonaParams };

const service = new PersonaService($apiAdminClient);

export function usePersonas(params: PersonaParams) {
    return useQuery({
        queryKey: personaKeys.list(params),
        queryFn: () => service.getAll(params).then((r) => r.data),
        placeholderData: (prev) => prev,
    });
}

/** Одна персона — шапка и вкладки страницы персоны */
export function usePersona(id: string) {
    return useQuery({
        queryKey: personaKeys.detail(id),
        queryFn: () => service.get(id).then((r) => r.data),
        // 404/403 повторять бессмысленно
        retry: false,
    });
}
