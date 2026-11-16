"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
    CreatePersonaModelDtoOutput,
    UpdatePersonaModelDtoOutput,
} from "@myorg/shared/form";
import { personaKeys, personaModelKeys } from "@/lib/tanstack/keys";
import PersonaModelService from "@/services/persona/personaModel.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

const service = new PersonaModelService($apiAdminClient);

export function usePersonaModels(personaId: string) {
    return useQuery({
        queryKey: personaModelKeys.all(personaId),
        queryFn: () => service.getAll(personaId).then((r) => r.data),
    });
}

/** Список моделей + счётчик моделей у персоны и в списке персон */
export function usePersonaModelCache(personaId: string) {
    const queryClient = useQueryClient();
    return {
        sync() {
            queryClient.invalidateQueries({
                queryKey: personaModelKeys.all(personaId),
            });
            queryClient.invalidateQueries({
                queryKey: personaKeys.detail(personaId),
            });
            queryClient.invalidateQueries({ queryKey: personaKeys.lists() });
        },
    };
}

/** Для формы: ошибки полей и 409 обрабатывает сама форма */
export function createPersonaModel(
    personaId: string,
    body: CreatePersonaModelDtoOutput,
) {
    return service.create(personaId, body).then((r) => r.data);
}

export function updatePersonaModel(
    personaId: string,
    id: string,
    body: UpdatePersonaModelDtoOutput,
) {
    return service.update(personaId, id, body).then((r) => r.data);
}

export function useDeletePersonaModel(personaId: string) {
    const t = useTranslations();
    const { sync } = usePersonaModelCache(personaId);

    return useMutation({
        mutationFn: (id: string) => service.delete(personaId, id),
        onSuccess: () =>
            snackbarSuccess(
                t("pages.admin.personas.modelsTab.feedback.deleted"),
            ),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => sync(),
    });
}
