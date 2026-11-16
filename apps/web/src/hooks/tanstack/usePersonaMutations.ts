"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { PagedResult, PersonaDto } from "@myorg/shared/dto";
import {
    CreatePersonaDtoOutput,
    UpdatePersonaDtoOutput,
} from "@myorg/shared/form";
import { personaKeys } from "@/lib/tanstack/keys";
import PersonaService from "@/services/persona/persona.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

const service = new PersonaService($apiAdminClient);

type PersonaList = PagedResult<PersonaDto> | undefined;

/** Кэш списков персон — как useAdminListCache */
export function usePersonaListCache() {
    const queryClient = useQueryClient();

    function cancel() {
        return queryClient.cancelQueries({ queryKey: personaKeys.lists() });
    }

    function sync() {
        queryClient.invalidateQueries({ queryKey: personaKeys.lists() });
    }

    function remove(id: string) {
        queryClient.setQueriesData<PersonaList>(
            { queryKey: personaKeys.lists() },
            (old) => {
                if (!old) return old;
                return {
                    ...old,
                    data: old.data.filter((p) => p.id !== id),
                    meta: { ...old.meta, total: old.meta.total - 1 },
                };
            },
        );
    }

    /** Обновить персону в карточке и во всех списках */
    function update(persona: PersonaDto) {
        queryClient.setQueryData(personaKeys.detail(persona.id), persona);
        queryClient.setQueriesData<PersonaList>(
            { queryKey: personaKeys.lists() },
            (old) => {
                if (!old) return old;
                return {
                    ...old,
                    data: old.data.map((p) =>
                        p.id === persona.id ? persona : p,
                    ),
                };
            },
        );
    }

    /** Перечитать карточку персоны (например, после смены аватара — изменился updatedAt) */
    function syncDetail(id: string) {
        return queryClient.invalidateQueries({
            queryKey: personaKeys.detail(id),
        });
    }

    return { cancel, sync, remove, update, syncDetail };
}

/** Создание персоны — для форм (ошибки полей обрабатывает сама форма) */
export function createPersona(body: CreatePersonaDtoOutput) {
    return service.create(body).then((r) => r.data);
}

export function useDeletePersona() {
    const t = useTranslations();
    const queryClient = useQueryClient();
    const { cancel, remove, sync } = usePersonaListCache();

    return useMutation({
        mutationFn: (id: string) => service.delete(id),
        onMutate: () => cancel(),
        onSuccess: (_, id) => {
            remove(id);
            queryClient.removeQueries({ queryKey: personaKeys.detail(id) });
            snackbarSuccess(t("pages.admin.personas.feedback.deleted"));
        },
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => sync(),
    });
}

/** Правка имени/заметки — для формы (409 и ошибки полей обрабатывает форма) */
export function updatePersona(id: string, body: UpdatePersonaDtoOutput) {
    return service.update(id, body).then((r) => r.data);
}

export function useChangePersonaAvatar(id: string) {
    const t = useTranslations();
    const { syncDetail, sync } = usePersonaListCache();

    return {
        /** Для FormAvatarUpload: ошибки валидации поля показывает сама форма */
        changeAvatar: (file: File) => service.changeAvatar(id, file),
        onChanged: async () => {
            await syncDetail(id);
            sync();
        },
        deleteAvatar: async () => {
            try {
                await service.deleteAvatar(id);
                await syncDetail(id);
                sync();
            } catch (error) {
                errorHandler({ error, t });
            }
        },
    };
}
