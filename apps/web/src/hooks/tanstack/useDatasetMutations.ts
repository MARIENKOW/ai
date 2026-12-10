"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
    DatasetImageDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
} from "@myorg/shared/dto";
import {
    AugmentDatasetImagesDtoOutput,
    DescribeDatasetImagesDtoInput,
    GenerateDatasetImagesDtoOutput,
} from "@myorg/shared/form";
import { HTTP_STATUSES } from "@myorg/shared/http";
import { datasetKeys, personaKeys } from "@/lib/tanstack/keys";
import DatasetService from "@/services/persona/dataset.service";
import { $apiAdminClient } from "@/utils/api/admin/fetch.admin.client";
import { errorHandler } from "@/helpers/error/error.handler.helper";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import { snackbarWarning } from "@/utils/snackbar/snackbar.warning";
import { snackbarError } from "@/utils/snackbar/snackbar.error";
import { useTaskCache } from "@/hooks/tanstack/useTasks";
import { showModelSettingsError } from "@/components/aiModels/modelSettingsError";
import { useModelSettingsPush } from "@/components/aiModels/useModelSettingsPush";

const service = new DatasetService($apiAdminClient);

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

/**
 * Набор занят (409): генерацией (dataset.generating) или обучением LoRA, которое ещё
 * не забрало фото (dataset.training) — предупреждение, иначе общая обработка
 */
function handleDatasetError(
    error: unknown,
    t: Parameters<typeof errorHandler>[0]["t"],
) {
    if (
        isConflict(error) &&
        (error as { message?: string }).message === "dataset.generating"
    ) {
        snackbarWarning(t("pages.admin.personas.photos.generate.busy"));
        return;
    }
    if (
        isConflict(error) &&
        (error as { message?: string }).message === "dataset.training"
    ) {
        snackbarWarning(t("pages.admin.personas.photos.trainingBusy"));
        return;
    }
    errorHandler({ error, t });
}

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
        onError: (error) => handleDatasetError(error, t),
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
            describeTaskId,
        }: {
            imageId: string;
            caption: string;
            /** «Сохранить как подпись» из «Описать фото» — пометка «автоматическая» */
            describeTaskId?: string;
        }) =>
            service
                .updateImage(personaId, datasetId, imageId, {
                    caption,
                    describeTaskId,
                })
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
            handleDatasetError(error, t);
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
            handleDatasetError(error, t);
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

/** «Сгенерировать» в набор — для формы (ошибки полей обрабатывает форма); возвращает задачу */
/**
 * «Повторить» генерацию: новая задача с теми же настройками (промпт, количество, размер,
 * паспорт, набор, модель); seed — новые, поэтому фото другие
 */
export function useRepeatGeneration() {
    const t = useTranslations();
    const openSettings = useModelSettingsPush();
    const { syncAll } = useTaskCache();

    return useMutation({
        mutationFn: ({
            personaId,
            body,
        }: {
            personaId: string;
            body: GenerateDatasetImagesDtoOutput & {
                datasetId: string;
                referenceIds?: string[];
            };
        }) =>
            // «Дополнить» (были фото-референсы) — тем же путём, иначе обычная генерация
            body.referenceIds?.length
                ? augmentDatasetImages(personaId, body.datasetId, {
                      prompt: body.prompt,
                      count: body.count,
                      usePassport: body.usePassport,
                      datasetId: body.datasetId,
                      modelId: body.modelId,
                      referenceIds: body.referenceIds,
                      // Снимок настроек: изменились — сервер откажет со списком
                      config: body.config,
                      // Те же LoRA с той же силой (файл — по текущему выбору чекпоинта)
                      loras: body.loras ?? [],
                  })
                : generateDatasetImages(personaId, body.datasetId, body),
        onSuccess: () =>
            snackbarSuccess(t("pages.admin.personas.photos.generate.started")),
        onError: (error) => {
            // Изменились настройки модели / версия весов не скачана — с кнопкой «Открыть настройки»
            if (
                showModelSettingsError(
                    error,
                    t("pages.admin.aiModels.params.openSettings"),
                    openSettings,
                )
            ) {
                return;
            }
            // Ошибка поля формы (набор заполнен, нет модели) — тоже показываем
            const field = isApiErrorResponse(error)
                ? Object.values(
                      ((error as { data?: { fields?: object } }).data?.fields ??
                          {}) as Record<string, string[]>,
                  )[0]?.[0]
                : undefined;
            if (field) snackbarError(t(field as Parameters<typeof t>[0]));
            else handleDatasetError(error, t);
        },
        onSettled: () => syncAll(),
    });
}

/** «Описать фото»: задача; текст появится в её result (SSE обновит кэш задач) */
export function useDescribeImages(personaId: string, datasetId: string) {
    const t = useTranslations();
    const { upsert, syncLists } = useTaskCache();

    return useMutation({
        mutationFn: (body: DescribeDatasetImagesDtoInput) =>
            service.describe(personaId, datasetId, body).then((r) => r.data),
        onSuccess: (task) => upsert(task),
        onError: (error) => errorHandler({ error, t }),
        onSettled: () => syncLists(),
    });
}

/** «Дополнить»: задача генерации по фото-референсам (форма сама обрабатывает ошибки) */
export function augmentDatasetImages(
    personaId: string,
    id: string,
    body: AugmentDatasetImagesDtoOutput,
) {
    return service.augment(personaId, id, body).then((r) => r.data);
}

export function generateDatasetImages(
    personaId: string,
    id: string,
    body: GenerateDatasetImagesDtoOutput,
) {
    return service.generate(personaId, id, body).then((r) => r.data);
}
