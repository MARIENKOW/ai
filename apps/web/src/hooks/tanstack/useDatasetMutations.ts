"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
    DatasetImageDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
} from "@myorg/shared/dto";
import { HTTP_STATUSES } from "@myorg/shared/http";
import { datasetKeys, personaKeys } from "@/lib/tanstack/keys";
import DatasetService from "@/services/persona/dataset.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import { snackbarWarning } from "@/utils/snackbar/snackbar.warning";

const service = new DatasetService($apiAdminClient);

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

/** Кэш наборов персоны: детали, список и счётчики персоны */
export function useDatasetCache(personaId: string) {
    const queryClient = useQueryClient();
    const detailKey = (id: string) => datasetKeys.detail(personaId, id);

    function getDetail(id: string) {
        return queryClient.getQueryData<PersonaDatasetDetailsDto>(
            detailKey(id),
        );
    }

    /** Изменить фото набора; imageCount и обложка в списке пересчитываются */
    function setImages(
        id: string,
        updater: (images: DatasetImageDto[]) => DatasetImageDto[],
    ) {
        queryClient.setQueryData<PersonaDatasetDetailsDto>(
            detailKey(id),
            (old) => {
                if (!old) return old;
                const images = updater(old.images);
                return { ...old, images, imageCount: images.length };
            },
        );
        const images = getDetail(id)?.images;
        if (!images) return;
        queryClient.setQueryData<PersonaDatasetDto[]>(
            datasetKeys.list(personaId),
            (old) =>
                old?.map((d) =>
                    d.id === id
                        ? {
                              ...d,
                              imageCount: images.length,
                              cover: images[0]
                                  ? (images[0].train ?? images[0].original)
                                  : null,
                          }
                        : d,
                ),
        );
    }

    function cancel(id: string) {
        return queryClient.cancelQueries({ queryKey: detailKey(id) });
    }

    function syncDetail(id: string) {
        return queryClient.invalidateQueries({ queryKey: detailKey(id) });
    }

    /** Список наборов + счётчик наборов у персоны */
    function syncList() {
        queryClient.invalidateQueries({
            queryKey: datasetKeys.list(personaId),
        });
        queryClient.invalidateQueries({
            queryKey: personaKeys.detail(personaId),
        });
        queryClient.invalidateQueries({ queryKey: personaKeys.lists() });
    }

    return { getDetail, setImages, cancel, syncDetail, syncList };
}

export function useCreateDataset(personaId: string) {
    const t = useTranslations();
    const { syncList } = useDatasetCache(personaId);

    return useMutation({
        mutationFn: (name: string) =>
            service.create(personaId, { name }).then((r) => r.data),
        onSuccess: () =>
            snackbarSuccess(
                t("pages.admin.personas.photos.feedback.setCreated"),
            ),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => syncList(),
    });
}

export function useDeleteDataset(personaId: string) {
    const t = useTranslations();
    const queryClient = useQueryClient();
    const { syncList } = useDatasetCache(personaId);

    return useMutation({
        mutationFn: (id: string) => service.delete(personaId, id),
        onSuccess: (_, id) => {
            queryClient.removeQueries({
                queryKey: datasetKeys.detail(personaId, id),
            });
            snackbarSuccess(
                t("pages.admin.personas.photos.feedback.setDeleted"),
            );
        },
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => syncList(),
    });
}

export function useUpdateCaption(personaId: string, datasetId: string) {
    const t = useTranslations();
    const { setImages, cancel, syncDetail } = useDatasetCache(personaId);

    return useMutation({
        mutationFn: ({
            imageId,
            caption,
        }: {
            imageId: string;
            caption: string;
        }) =>
            service
                .updateImage(personaId, datasetId, imageId, { caption })
                .then((r) => r.data),
        onMutate: () => cancel(datasetId),
        onSuccess: (updated) => {
            setImages(datasetId, (images) =>
                images.map((i) => (i.id === updated.id ? updated : i)),
            );
            snackbarSuccess(t("pages.admin.personas.photos.caption.saved"));
        },
        onError: (error) => {
            errorHandler({ error, t });
            syncDetail(datasetId);
        },
    });
}

/** Порядок меняется на экране сразу; при ошибке — перечитываем набор */
export function useReorderImages(personaId: string, datasetId: string) {
    const t = useTranslations();
    const { setImages, cancel, syncDetail } = useDatasetCache(personaId);

    return useMutation({
        mutationFn: (ordered: DatasetImageDto[]) =>
            service.reorderImages(
                personaId,
                datasetId,
                ordered.map((i) => i.id),
            ),
        onMutate: async (ordered) => {
            await cancel(datasetId);
            setImages(datasetId, () =>
                ordered.map((img, position) => ({ ...img, position })),
            );
        },
        onError: (error) => {
            if (isConflict(error)) {
                snackbarWarning(
                    t("pages.admin.personas.photos.feedback.conflict"),
                );
            } else {
                errorHandler({ error, t });
            }
            syncDetail(datasetId);
        },
    });
}

export function useDeleteDatasetImages(personaId: string, datasetId: string) {
    const t = useTranslations();
    const { setImages, cancel, syncDetail, getDetail } =
        useDatasetCache(personaId);

    return useMutation({
        mutationFn: (ids: string[]) =>
            service.deleteImages(personaId, datasetId, ids),
        onMutate: async (ids) => {
            await cancel(datasetId);
            const previous = getDetail(datasetId)?.images;
            setImages(datasetId, (images) =>
                images.filter((i) => !ids.includes(i.id)),
            );
            return { previous };
        },
        onSuccess: (_, ids) =>
            snackbarSuccess(
                ids.length === 1
                    ? t("pages.admin.personas.photos.feedback.deleted")
                    : t("pages.admin.personas.photos.feedback.deletedMany", {
                          count: ids.length,
                      }),
            ),
        onError: (error, _, ctx) => {
            if (ctx?.previous) setImages(datasetId, () => ctx.previous!);
            errorHandler({ error, t });
        },
        onSettled: () => syncDetail(datasetId),
    });
}

/**
 * Перенос фото в другой набор (или «Запас»): из текущего набора убираются сразу,
 * целевой набор и список наборов перечитываются.
 */
export function useMoveDatasetImages(personaId: string, datasetId: string) {
    const t = useTranslations();
    const { setImages, cancel, syncDetail, getDetail, syncList } =
        useDatasetCache(personaId);

    return useMutation({
        mutationFn: ({
            ids,
            to,
        }: {
            ids: string[];
            to: PersonaDatasetDto;
            toName: string;
        }) => service.moveImages(personaId, datasetId, ids, to.id),
        onMutate: async ({ ids }) => {
            await cancel(datasetId);
            const previous = getDetail(datasetId)?.images;
            setImages(datasetId, (images) =>
                images.filter((i) => !ids.includes(i.id)),
            );
            return { previous };
        },
        onSuccess: (_, { ids, toName }) =>
            snackbarSuccess(
                t("pages.admin.personas.photos.move.moved", {
                    count: ids.length,
                    name: toName,
                }),
            ),
        onError: (error, _, ctx) => {
            if (ctx?.previous) setImages(datasetId, () => ctx.previous!);
            errorHandler({ error, t });
        },
        onSettled: (_, __, { to }) => {
            syncDetail(datasetId);
            syncDetail(to.id);
            syncList();
        },
    });
}

/** Правка имени/заметки набора — для формы (409 и ошибки полей обрабатывает форма) */
export function updateDataset(
    personaId: string,
    id: string,
    body: { name?: string; note?: string; updatedAt: string },
) {
    return service.update(personaId, id, body).then((r) => r.data);
}
