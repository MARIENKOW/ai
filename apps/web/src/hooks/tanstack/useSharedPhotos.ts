"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto, SharedPhotosDto } from "@myorg/shared/dto";
import { datasetKeys, personaKeys, sharedPhotoKeys } from "@/lib/tanstack/keys";
import SharedPhotosService from "@/services/persona/sharedPhotos.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { handleDatasetError } from "@/hooks/tanstack/useDatasetMutations";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

const service = new SharedPhotosService($apiAdminClient);

/** «Общая папка» текущего админа */
export function useSharedPhotos() {
    return useQuery({
        queryKey: sharedPhotoKeys.all,
        queryFn: () => service.get().then((r) => r.data),
    });
}

/** Убрать фото из папки в кэше сразу (откат — при ошибке) */
function useSharedCache() {
    const queryClient = useQueryClient();
    const remove = async (ids: string[]) => {
        await queryClient.cancelQueries({ queryKey: sharedPhotoKeys.all });
        const previous = queryClient.getQueryData<SharedPhotosDto>(
            sharedPhotoKeys.all,
        );
        queryClient.setQueryData<SharedPhotosDto>(sharedPhotoKeys.all, (old) =>
            old
                ? { images: old.images.filter((i) => !ids.includes(i.id)) }
                : old,
        );
        return { previous };
    };
    const restore = (previous?: SharedPhotosDto) => {
        if (previous) queryClient.setQueryData(sharedPhotoKeys.all, previous);
    };
    const sync = () =>
        queryClient.invalidateQueries({ queryKey: sharedPhotoKeys.all });
    return { queryClient, remove, restore, sync };
}

/** Из общей папки — в набор персоны */
export function useMoveFromShared() {
    const t = useTranslations();
    const { queryClient, remove, restore, sync } = useSharedCache();

    return useMutation({
        mutationFn: ({ ids, to }: { ids: string[]; to: PersonaDatasetDto }) =>
            service.move({ ids, personaId: to.personaId, toDatasetId: to.id }),
        onMutate: ({ ids }) => remove(ids),
        onSuccess: (_, { ids, to }) =>
            snackbarSuccess(
                t("pages.admin.personas.photos.move.moved", {
                    count: ids.length,
                    name: to.name,
                }),
            ),
        onError: (error, _, ctx) => {
            restore(ctx?.previous);
            handleDatasetError(error, t);
        },
        onSettled: (_, __, { to }) => {
            sync();
            queryClient.invalidateQueries({
                queryKey: datasetKeys.all(to.personaId),
            });
            queryClient.invalidateQueries({
                queryKey: personaKeys.detail(to.personaId),
            });
            queryClient.invalidateQueries({ queryKey: personaKeys.lists() });
        },
    });
}

export function useDeleteSharedPhotos() {
    const t = useTranslations();
    const { remove, restore, sync } = useSharedCache();

    return useMutation({
        mutationFn: (ids: string[]) => service.delete(ids),
        onMutate: (ids) => remove(ids),
        onSuccess: (_, ids) =>
            snackbarSuccess(
                ids.length === 1
                    ? t("pages.admin.personas.photos.feedback.deleted")
                    : t("pages.admin.personas.photos.feedback.deletedMany", {
                          count: ids.length,
                      }),
            ),
        onError: (error, _, ctx) => {
            restore(ctx?.previous);
            handleDatasetError(error, t);
        },
        onSettled: () => sync(),
    });
}
