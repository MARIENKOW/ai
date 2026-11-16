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
