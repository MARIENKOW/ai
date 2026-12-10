"use client";

import { useState } from "react";
import { Box, DialogContent, DialogTitle, ListItemIcon } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useDroppable } from "@dnd-kit/core";
import { datasetPanelDropId } from "@/components/persona/photos/dropIds";
import { usePhotoDrag } from "@/components/persona/shared/PhotoDndProvider";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ReplayIcon from "@mui/icons-material/Replay";
import SubjectIcon from "@mui/icons-material/Subject";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useTranslations } from "next-intl";
import { DatasetImageDto, PersonaDatasetDto } from "@myorg/shared/dto";
import LoadingElement from "@/components/feedback/LoadingElement";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledButton } from "@/components/ui/StyledButton";
import DatasetEditForm from "@/components/form/DatasetEditForm";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { DatasetProgress } from "@/components/persona/photos/DatasetProgress";
import { DatasetUploader } from "@/components/persona/photos/DatasetUploader";
import { DatasetImageGrid } from "@/components/persona/photos/DatasetImageGrid";
import {
    DatasetImageViewer,
    PendingSlide,
} from "@/components/persona/photos/DatasetImageViewer";
import { DatasetSelectionBar } from "@/components/persona/photos/DatasetSelectionBar";
import { DatasetTips } from "@/components/persona/photos/DatasetTips";
import { DatasetGenerateDialog } from "@/components/persona/photos/DatasetGenerateDialog";
import { DatasetGenerations } from "@/components/persona/photos/DatasetGenerations";
import {
    PendingTile,
    PendingTileState,
} from "@/components/persona/photos/PendingTile";
import {
    DatasetGeneration,
    GenerationItem,
    GenerationRepeat,
    isPendingItem,
    repeatFromImage,
    useDatasetCaptionings,
    useDatasetGenerations,
} from "@/components/persona/photos/useDatasetGenerations";
import { DatasetCaptionDialog } from "@/components/persona/photos/DatasetCaptionDialog";
import { StyledChip } from "@/components/ui/StyledChip";
import { useSkipTaskItem } from "@/hooks/tanstack/useTasks";
import { MoveToMenu } from "@/components/persona/photos/MoveToMenu";
import {
    setPhotoSort,
    sortImages,
    usePhotoSort,
} from "@/components/persona/photos/photoSort";
import { useConfirm } from "@/hooks/useConfirm";
import { useDataset } from "@/hooks/tanstack/useDatasets";
import { useAvatarFromDataset } from "@/hooks/tanstack/usePersonaMutations";
import {
    useDeleteDataset,
    useDeleteDatasetImages,
    useMoveDatasetImages,
    useMoveToShared,
} from "@/hooks/tanstack/useDatasetMutations";

const IMAGE_FILTERS = ["all", "uploaded", "generated"] as const;
type ImageFilter = (typeof IMAGE_FILTERS)[number];

interface Props {
    personaId: string;
    summary: PersonaDatasetDto;
    /** Все наборы персоны — для «Переместить в…» */
    datasets: PersonaDatasetDto[];
    selected: Set<string>;
    onToggle: (id: string) => void;
    onClearSelection: () => void;
    onDeleted: () => void;
}

export function DatasetPanel({
    personaId,
    summary,
    datasets,
    selected,
    onToggle,
    onClearSelection,
    onDeleted,
}: Props) {
    const t = useTranslations();
    const { data, error, refetch } = useDataset(personaId, summary.id);
    const { confirm, confirmDialog } = useConfirm();
    const removeSet = useDeleteDataset(personaId);
    const removeImages = useDeleteDatasetImages(personaId, summary.id);
    const move = useMoveDatasetImages(personaId, summary.id);
    const cover = useAvatarFromDataset(personaId);

    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    // Что открыто в просмотре: фото (id) или заготовка генерации («задача:номер»). По ключу, а не по
    // номеру: заготовка стала фото — просмотр переходит на него, не закрываясь. index — запасной
    // (фото удалили — просмотр сдвигается на соседнее)
    const [viewer, setViewer] = useState<{ key: string; index: number } | null>(
        null,
    );
    const [editOpen, setEditOpen] = useState(false);
    const [generateOpen, setGenerateOpen] = useState(false);
    // «Сгенерировать по описанию» из просмотра фото — окно с готовым промптом
    const [generatePrompt, setGeneratePrompt] = useState<string>();

    // «Дополнить»: выбранные фото — референсы (окно то же, что «Сгенерировать»)
    const [augmentRefs, setAugmentRefs] = useState<DatasetImageDto[]>();
    // «Повторить» (шторка генераций): окно с настройками прошлого запуска
    const [repeat, setRepeat] = useState<GenerationRepeat>();

    const openGenerate = (prompt?: string) => {
        setGeneratePrompt(prompt);
        setAugmentRefs(undefined);
        setRepeat(undefined);
        setGenerateOpen(true);
    };

    // «Подписать фото»: весь набор (кнопка в шапке) или выбранные (панель выбора)
    const [captionImages, setCaptionImages] = useState<DatasetImageDto[]>();

    const openAugment = (refs: DatasetImageDto[]) => {
        if (refs.length === 0) return;
        setGeneratePrompt(undefined);
        setAugmentRefs(refs);
        setRepeat(undefined);
        setGenerateOpen(true);
    };

    // «Повторить»: окно заполнено настройками запуска; фото-образцы «Дополнить» — те, что ещё в наборе
    // (удалённые или перенесённые окно покажет предупреждением)
    const openRepeat = (next: GenerationRepeat) => {
        const all = data?.images ?? [];
        const refs = next.launch.referenceIds
            .map((id) => all.find((i) => i.id === id))
            .filter((i): i is DatasetImageDto => !!i);
        setGeneratePrompt(undefined);
        setAugmentRefs(refs.length ? refs : undefined);
        setRepeat(next);
        setGenerateOpen(true);
    };

    const handleEdit = () => {
        setAnchor(null);
        setEditOpen(true);
    };

    const handleDeleteSet = async () => {
        setAnchor(null);
        const ok = await confirm({
            title: `${t("pages.admin.personas.photos.deleteSet")} «${summary.name}»?`,
            description: t("pages.admin.personas.photos.deleteSetWarning", {
                count: summary.imageCount,
            }),
        });
        if (ok) removeSet.mutate(summary.id, { onSuccess: onDeleted });
    };

    const handleDeleteSelected = async () => {
        const ids = [...selected];
        const ok = await confirm({
            title: t("pages.admin.personas.photos.selection.deleteTitle", {
                count: ids.length,
            }),
        });
        if (!ok) return;
        removeImages.mutate(ids, { onSuccess: onClearSelection });
    };

    const moveTo = (ids: string[], to: PersonaDatasetDto) =>
        move.mutate(
            { ids, to, toName: to.name },
            { onSuccess: onClearSelection },
        );
    const toShared = useMoveToShared(personaId, summary.id);
    const moveToShared = (ids: string[]) =>
        toShared.mutate(ids, { onSuccess: onClearSelection });

    const allImages = data?.images ?? [];
    const generations = useDatasetGenerations(personaId, summary.id, allImages);
    const captionings = useDatasetCaptionings(personaId, summary.id, allImages);
    // Фото, которое сейчас подписывается, — индикатор на его плитке
    const describingIds = new Set(
        captionings.flatMap((g) =>
            g.items
                .filter((i) => i.state === "running" && i.imageId)
                .map((i) => i.imageId!),
        ),
    );
    const skipItem = useSkipTaskItem();
    // «Сгенерированные» — всё, что сделала нейросеть: по тексту и «Дополнить»
    const isAi = (i: DatasetImageDto) => i.source !== "UPLOAD";
    const generatedCount = allImages.filter(isAi).length;
    // Фильтр: при «Все» — обычная сетка с перетаскиванием для порядка
    const [filter, setFilter] = useState<ImageFilter>("all");
    // Сортировка — только показ (порядок набора не меняется), запоминается в браузере
    const sort = usePhotoSort();
    const images = sortImages(
        filter === "all"
            ? allImages
            : allImages.filter((i) =>
                  filter === "generated" ? isAi(i) : !isAi(i),
              ),
        sort,
    );
    // Перетаскивать для порядка можно, когда видно весь набор (в любом из двух порядков)
    const reversed = sort === "newest";
    const reorderable = filter === "all";
    const showFilter = generatedCount > 0;
    const generating = generations.some((g) => g.active);

    // Заготовки — в порядке запуска (generations — новые сверху, как в шторке), после фото.
    // «Сначала новые» — наоборот и перед фото: готовое фото встаёт ровно на место заготовки
    const pendingFirst = reversed;
    const launched = [...generations]
        .reverse()
        .flatMap((g) =>
            g.items.filter(isPendingItem).map((item) => ({ g, item })),
        );
    const pending =
        filter === "uploaded"
            ? []
            : pendingFirst
              ? launched.reverse()
              : launched;
    // Просмотр листает фото и заготовки в том же порядке, что сетка
    const imagesFrom = pendingFirst ? pending.length : 0;
    const pendingFrom = pendingFirst ? 0 : images.length;
    const pendingKeys = pending.map(({ item }) => pendingKey(item));
    const imageKeys = images.map((i) => i.id);
    const slideKeys = pendingFirst
        ? [...pendingKeys, ...imageKeys]
        : [...imageKeys, ...pendingKeys];
    const viewerIndex = resolveViewer(
        viewer,
        slideKeys,
        imagesFrom,
        images,
        generations,
    );
    // Держим выбор свежим: заготовка стала фото (ключ → id фото), перед ней что-то добавилось или
    // её отменили (показываем соседнее — оно и становится выбранным)
    const viewerKey = viewerIndex !== null ? slideKeys[viewerIndex] : undefined;
    if (
        viewer &&
        viewerIndex !== null &&
        viewerKey !== undefined &&
        (viewerKey !== viewer.key || viewerIndex !== viewer.index)
    ) {
        setViewer({ key: viewerKey, index: viewerIndex });
    }
    const openViewer = (index: number | null) =>
        setViewer(
            index === null || slideKeys[index] === undefined
                ? null
                : { key: slideKeys[index], index },
        );
    const pendingSlides: PendingSlide[] = pending.map(({ g, item }) => ({
        item,
        launch: g.launch,
        source: g.references > 0 ? "AUGMENTED" : "GENERATED",
        aspectRatio: aspectOf(g, allImages),
        canCancel: !g.task.cancelRequested && item.state !== "saving",
    }));

    // Из шторки «Генерация»: открыть готовое фото (сбросив фильтр, если оно скрыто)
    const openImage = (imageId: string) => {
        const index = images.findIndex((i) => i.id === imageId);
        if (index >= 0)
            return setViewer({ key: imageId, index: index + imagesFrom });
        const all = allImages.findIndex((i) => i.id === imageId);
        if (all >= 0) {
            // Номер — запасной: после сброса фильтра просмотр найдёт фото по ключу
            setFilter("all");
            setViewer({ key: imageId, index: all + imagesFrom });
        }
    };

    // Из шторки: ещё не готовое фото — тот же просмотр с заглушкой (при «Загруженные» заготовок нет)
    const openPending = (taskId: string, index: number) => {
        const key = `${taskId}:${index}`;
        if (filter === "uploaded") setFilter("all");
        const at = pending.findIndex(({ item }) => pendingKey(item) === key);
        // Номер — запасной: после сброса фильтра просмотр найдёт заготовку по ключу
        setViewer({
            key,
            index:
                (pendingFirst
                    ? 0
                    : filter === "uploaded"
                      ? allImages.length
                      : images.length) + Math.max(0, at),
        });
    };

    const pendingTiles =
        pending.length === 0
            ? null
            : pending.map(({ g, item }, at) => (
                  <PendingTile
                      key={pendingKey(item)}
                      state={item.state as PendingTileState}
                      progress={item.progress}
                      step={item.step}
                      steps={item.steps}
                      waiting={item.waiting}
                      onOpen={() =>
                          setViewer({
                              key: pendingKey(item),
                              index: pendingFrom + at,
                          })
                      }
                      removing={
                          skipItem.isPending &&
                          skipItem.variables?.id === item.taskId &&
                          skipItem.variables.index === item.index
                      }
                      onRemove={
                          g.task.cancelRequested
                              ? undefined
                              : () =>
                                    skipItem.mutate({
                                        id: item.taskId,
                                        index: item.index,
                                    })
                      }
                  />
              ));

    return (
        <SharedDropZone datasetId={summary.id}>
            {confirmDialog}
            <StyledDialog
                open={editOpen}
                onClose={() => setEditOpen(false)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle sx={{ pb: 1 }}>
                    {t("pages.admin.personas.photos.edit")}
                </DialogTitle>
                <DialogContent sx={{ pt: "7px !important" }}>
                    {editOpen && (
                        <DatasetEditForm
                            personaId={personaId}
                            dataset={data ?? summary}
                            onClose={() => setEditOpen(false)}
                        />
                    )}
                </DialogContent>
            </StyledDialog>

            <DatasetCaptionDialog
                personaId={personaId}
                datasetId={summary.id}
                open={!!captionImages}
                images={captionImages ?? []}
                onClose={() => setCaptionImages(undefined)}
                onStarted={onClearSelection}
            />

            <DatasetGenerateDialog
                personaId={personaId}
                open={generateOpen}
                dataset={data ?? summary}
                initialPrompt={generatePrompt}
                references={augmentRefs}
                repeat={repeat}
                onClose={() => setGenerateOpen(false)}
            />

            {/* Шапка набора */}
            <Box
                sx={{
                    p: 2,
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                }}
            >
                <Box display="flex" alignItems="center" gap={1}>
                    <Box flex={1} minWidth={0}>
                        <StyledTypography
                            variant="h6"
                            fontWeight={800}
                            noWrap
                            title={summary.name}
                        >
                            {summary.name}
                        </StyledTypography>
                        {summary.note && (
                            <StyledTypography
                                variant="body2"
                                color="text.secondary"
                            >
                                {summary.note}
                            </StyledTypography>
                        )}
                    </Box>
                    {allImages.length > 0 && (
                        <StyledTooltip
                            title={t(
                                "pages.admin.personas.photos.captionRun.buttonHint",
                            )}
                        >
                            <StyledButton
                                variant="outlined"
                                color="secondary"
                                size="small"
                                startIcon={<SubjectIcon />}
                                onClick={() => setCaptionImages(allImages)}
                                sx={{ flexShrink: 0 }}
                            >
                                {t(
                                    "pages.admin.personas.photos.captionRun.button",
                                )}
                            </StyledButton>
                        </StyledTooltip>
                    )}
                    <StyledButton
                        variant="contained"
                        size="small"
                        startIcon={<AutoAwesomeIcon />}
                        onClick={() => openGenerate()}
                        sx={{ flexShrink: 0 }}
                    >
                        {t("pages.admin.personas.photos.generate.button")}
                    </StyledButton>
                    <>
                        <StyledIconButton
                            onClick={(e) => setAnchor(e.currentTarget)}
                        >
                            <MoreVertIcon />
                        </StyledIconButton>
                        <StyledMenu
                            anchorEl={anchor}
                            open={!!anchor}
                            onClose={() => setAnchor(null)}
                            anchorOrigin={{
                                vertical: "bottom",
                                horizontal: "right",
                            }}
                            transformOrigin={{
                                vertical: "top",
                                horizontal: "right",
                            }}
                        >
                            <StyledMenuItem onClick={handleEdit}>
                                <ListItemIcon>
                                    <EditOutlinedIcon fontSize="small" />
                                </ListItemIcon>
                                {t("pages.admin.personas.photos.edit")}
                            </StyledMenuItem>
                            <StyledMenuItem
                                onClick={handleDeleteSet}
                                sx={{ color: "error.main" }}
                            >
                                <ListItemIcon sx={{ color: "inherit" }}>
                                    <DeleteOutlineIcon fontSize="small" />
                                </ListItemIcon>
                                {t("pages.admin.personas.photos.deleteSet")}
                            </StyledMenuItem>
                        </StyledMenu>
                    </>
                </Box>
                <DatasetProgress
                    count={data?.imageCount ?? summary.imageCount}
                />
            </Box>

            {error && !data ? (
                <ErrorHandlerElement error={error} reset={() => refetch()} />
            ) : !data ? (
                <LoadingElement />
            ) : allImages.length === 0 && !generating ? (
                <Box display="flex" flexDirection="column" gap={2}>
                    <Box textAlign="center" py={2} color="text.secondary">
                        <AddPhotoAlternateOutlinedIcon
                            sx={{ fontSize: 48, color: "text.disabled" }}
                        />
                        <StyledTypography
                            variant="h6"
                            fontWeight={700}
                            color="text.primary"
                        >
                            {t("pages.admin.personas.photos.empty.title")}
                        </StyledTypography>
                        <StyledTypography variant="body2">
                            {t("pages.admin.personas.photos.empty.hint")}
                        </StyledTypography>
                    </Box>
                    <DatasetUploader
                        personaId={personaId}
                        datasetId={summary.id}
                        large
                    />
                    <DatasetGenerations
                        generations={generations}
                        onOpenImage={openImage}
                        onOpenPending={openPending}
                        onRepeat={(g) =>
                            g.launch &&
                            openRepeat({
                                launch: g.launch,
                                count: g.repeatCount,
                            })
                        }
                    />
                    <DatasetGenerations
                        kind="caption"
                        generations={captionings}
                        onOpenImage={openImage}
                    />
                    <DatasetTips defaultOpen />
                </Box>
            ) : (
                <>
                    <DatasetUploader
                        personaId={personaId}
                        datasetId={summary.id}
                    />
                    <DatasetGenerations
                        generations={generations}
                        onOpenImage={openImage}
                        onOpenPending={openPending}
                        onRepeat={(g) =>
                            g.launch &&
                            openRepeat({
                                launch: g.launch,
                                count: g.repeatCount,
                            })
                        }
                    />
                    <DatasetGenerations
                        kind="caption"
                        generations={captionings}
                        onOpenImage={openImage}
                    />
                    <DatasetTips />
                    <Box
                        display="flex"
                        alignItems="center"
                        gap={1}
                        flexWrap="wrap"
                    >
                        {showFilter &&
                            IMAGE_FILTERS.map((f) => (
                                <StyledChip
                                    key={f}
                                    size="small"
                                    clickable
                                    label={t(
                                        `pages.admin.personas.photos.filter.${f}`,
                                        {
                                            count:
                                                f === "all"
                                                    ? allImages.length
                                                    : f === "generated"
                                                      ? generatedCount
                                                      : allImages.length -
                                                        generatedCount,
                                        },
                                    )}
                                    color={filter === f ? "primary" : "default"}
                                    variant={
                                        filter === f ? "filled" : "outlined"
                                    }
                                    onClick={() => {
                                        setFilter(f);
                                        setViewer(null);
                                    }}
                                />
                            ))}
                        <StyledTypography
                            variant="caption"
                            color="text.disabled"
                            ml={showFilter ? "auto" : 0}
                        >
                            {t(
                                filter === "all"
                                    ? "pages.admin.personas.photos.drag"
                                    : "pages.admin.personas.photos.filter.dragHint",
                            )}
                        </StyledTypography>
                        {/* Сначала старые (порядок набора) / сначала новые — как в «Приглашениях» */}
                        <StyledChip
                            icon={
                                reversed ? (
                                    <ArrowDownwardIcon />
                                ) : (
                                    <ArrowUpwardIcon />
                                )
                            }
                            label={t(
                                reversed
                                    ? "common.sortNewest"
                                    : "common.sortOldest",
                            )}
                            onClick={() => {
                                setPhotoSort(reversed ? "oldest" : "newest");
                                setViewer(null);
                            }}
                            color="primary"
                            variant="outlined"
                            size="small"
                            sx={{ ml: showFilter ? 0 : "auto" }}
                        />
                    </Box>
                    <DatasetImageGrid
                        images={images}
                        describingIds={describingIds}
                        pending={pendingTiles}
                        pendingFirst={pendingFirst}
                        sortable={reorderable}
                        selected={selected}
                        onToggle={onToggle}
                        onOpen={(i) => openViewer(i + imagesFrom)}
                    />
                    <DatasetSelectionBar
                        count={selected.size}
                        onCaption={() =>
                            setCaptionImages(
                                allImages.filter((i) => selected.has(i.id)),
                            )
                        }
                        onAugment={() =>
                            openAugment(
                                allImages.filter((i) => selected.has(i.id)),
                            )
                        }
                        loading={removeImages.isPending}
                        onDelete={handleDeleteSelected}
                        onClear={onClearSelection}
                        moveMenu={
                            <MoveToMenu
                                datasets={datasets}
                                currentId={summary.id}
                                loading={move.isPending || toShared.isPending}
                                onMove={(to) => moveTo([...selected], to)}
                                onMoveToShared={() =>
                                    moveToShared([...selected])
                                }
                            />
                        }
                    />
                    <DatasetImageViewer
                        personaId={personaId}
                        datasetId={summary.id}
                        images={images}
                        pending={pendingSlides}
                        pendingFirst={pendingFirst}
                        index={viewerIndex}
                        onIndexChange={openViewer}
                        onGenerateFrom={(prompt) => {
                            setViewer(null);
                            openGenerate(prompt);
                        }}
                        renderMove={(image) => (
                            <>
                                {/* «Дополнить» по этому фото — новые позы и сцены той же персоны */}
                                <StyledButton
                                    fullWidth
                                    variant="contained"
                                    startIcon={<AutoFixHighIcon />}
                                    onClick={() => {
                                        setViewer(null);
                                        openAugment([image]);
                                    }}
                                >
                                    {t(
                                        "pages.admin.personas.photos.augment.fromPhoto",
                                    )}
                                </StyledButton>
                                {/* «Повторить» — окно генерации с настройками этого фото (одно фото) */}
                                {image.generation && (
                                    <StyledButton
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<ReplayIcon />}
                                        onClick={() => {
                                            setViewer(null);
                                            openRepeat(
                                                repeatFromImage(
                                                    image.generation!,
                                                ),
                                            );
                                        }}
                                    >
                                        {t(
                                            "pages.admin.personas.photos.generate.queue.repeat",
                                        )}
                                    </StyledButton>
                                )}
                                <StyledButton
                                    fullWidth
                                    variant="outlined"
                                    startIcon={<AccountCircleOutlinedIcon />}
                                    loading={cover.isPending}
                                    onClick={() => cover.mutate(image.id)}
                                >
                                    {t(
                                        "pages.admin.personas.photos.viewer.makeCover",
                                    )}
                                </StyledButton>
                                <MoveToMenu
                                    datasets={datasets}
                                    currentId={summary.id}
                                    size="medium"
                                    fullWidth
                                    loading={
                                        move.isPending || toShared.isPending
                                    }
                                    onMove={(to) => moveTo([image.id], to)}
                                    onMoveToShared={() =>
                                        moveToShared([image.id])
                                    }
                                />
                            </>
                        )}
                    />
                </>
            )}
        </SharedDropZone>
    );
}

const pendingKey = (item: GenerationItem) => `${item.taskId}:${item.index}`;

/**
 * Номер открытого в просмотре: по ключу; заготовка стала фото — номер этого фото;
 * не нашли (удалили, отменили) — запасной номер, просмотр сам сдвинется на соседнее
 */
function resolveViewer(
    viewer: { key: string; index: number } | null,
    slideKeys: string[],
    imagesFrom: number,
    images: DatasetImageDto[],
    generations: DatasetGeneration[],
): number | null {
    if (!viewer) return null;
    const found = slideKeys.indexOf(viewer.key);
    if (found >= 0) return found;
    const readyId = generations
        .flatMap((g) => g.items)
        .find((item) => pendingKey(item) === viewer.key)?.imageId;
    const ready = readyId ? images.findIndex((i) => i.id === readyId) : -1;
    return ready >= 0 ? ready + imagesFrom : viewer.index;
}

/** Пропорции будущего фото: размер запуска, у «Дополнить» — как у первого фото-образца */
function aspectOf(g: DatasetGeneration, images: DatasetImageDto[]): number {
    const launch = g.launch;
    if (launch?.width && launch.height) return launch.width / launch.height;
    const ref = images.find((i) => i.id === launch?.referenceIds[0]);
    return ref ? ref.original.width / ref.original.height : 1;
}

/**
 * Открытый набор — цель для фото из общей папки (и пустой тоже). Отдельной обёрткой:
 * при наведении перерисовывается только она, содержимое набора — нет
 */
function SharedDropZone({
    datasetId,
    children,
}: {
    datasetId: string;
    children: React.ReactNode;
}) {
    const fromShared = usePhotoDrag()?.from === "shared";
    const { setNodeRef, isOver } = useDroppable({
        id: datasetPanelDropId(datasetId),
        disabled: !fromShared,
    });
    return (
        <Box
            ref={setNodeRef}
            display="flex"
            flexDirection="column"
            gap={2}
            minWidth={0}
            sx={(theme) => ({
                borderRadius: 3,
                outline: fromShared ? "2px dashed" : "none",
                outlineColor: theme.palette.primary.main,
                outlineOffset: 6,
                bgcolor: isOver
                    ? alpha(theme.palette.primary.main, 0.06)
                    : "transparent",
                transition: "background-color 0.15s",
            })}
        >
            {children}
        </Box>
    );
}
