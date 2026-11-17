"use client";

import { useState } from "react";
import { Box, DialogContent, DialogTitle, ListItemIcon } from "@mui/material";
import { alpha } from "@mui/material/styles";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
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
import { DatasetImageViewer } from "@/components/persona/photos/DatasetImageViewer";
import { DatasetSelectionBar } from "@/components/persona/photos/DatasetSelectionBar";
import { DatasetTips } from "@/components/persona/photos/DatasetTips";
import { DatasetGenerateDialog } from "@/components/persona/photos/DatasetGenerateDialog";
import { DatasetGenerations } from "@/components/persona/photos/DatasetGenerations";
import {
    PendingTile,
    PendingTileState,
} from "@/components/persona/photos/PendingTile";
import {
    useDatasetCaptionings,
    useDatasetGenerations,
} from "@/components/persona/photos/useDatasetGenerations";
import { DatasetCaptionDialog } from "@/components/persona/photos/DatasetCaptionDialog";
import { StyledChip } from "@/components/ui/StyledChip";
import { useSkipTaskItem } from "@/hooks/tanstack/useTasks";
import { MoveToMenu } from "@/components/persona/photos/MoveToMenu";
import { useDatasetName } from "@/components/persona/photos/useDatasetName";
import { useConfirm } from "@/hooks/useConfirm";
import { useDataset } from "@/hooks/tanstack/useDatasets";
import { useAvatarFromDataset } from "@/hooks/tanstack/usePersonaMutations";
import {
    useDeleteDataset,
    useDeleteDatasetImages,
    useMoveDatasetImages,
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
    const nameOf = useDatasetName();
    const reserve = summary.kind === "RESERVE";
    const { data, error, refetch } = useDataset(personaId, summary.id);
    const { confirm, confirmDialog } = useConfirm();
    const removeSet = useDeleteDataset(personaId);
    const removeImages = useDeleteDatasetImages(personaId, summary.id);
    const move = useMoveDatasetImages(personaId, summary.id);
    const cover = useAvatarFromDataset(personaId);

    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [viewer, setViewer] = useState<number | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [generateOpen, setGenerateOpen] = useState(false);
    // «Сгенерировать по описанию» из просмотра фото — окно с готовым промптом
    const [generatePrompt, setGeneratePrompt] = useState<string>();

    // «Дополнить»: выбранные фото — референсы (окно то же, что «Сгенерировать»)
    const [augmentRefs, setAugmentRefs] = useState<DatasetImageDto[]>();

    const openGenerate = (prompt?: string) => {
        setGeneratePrompt(prompt);
        setAugmentRefs(undefined);
        setGenerateOpen(true);
    };

    // «Подписать фото»: весь набор (кнопка в шапке) или выбранные (панель выбора)
    const [captionImages, setCaptionImages] = useState<DatasetImageDto[]>();

    const openAugment = (refs: DatasetImageDto[]) => {
        if (refs.length === 0) return;
        setGeneratePrompt(undefined);
        setAugmentRefs(refs);
        setGenerateOpen(true);
    };
    const reserveSet = datasets.find((d) => d.kind === "RESERVE");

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
            { ids, to, toName: nameOf(to) },
            { onSuccess: onClearSelection },
        );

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
    const images =
        filter === "all"
            ? allImages
            : allImages.filter((i) =>
                  filter === "generated" ? isAi(i) : !isAi(i),
              );
    const showFilter = generatedCount > 0;
    const generating = generations.some((g) => g.active);

    // Из шторки «Генерация»: открыть готовое фото (сбросив фильтр, если оно скрыто)
    const openImage = (imageId: string) => {
        const index = images.findIndex((i) => i.id === imageId);
        if (index >= 0) return setViewer(index);
        const all = allImages.findIndex((i) => i.id === imageId);
        if (all >= 0) {
            setFilter("all");
            setViewer(all);
        }
    };

    const pendingTiles =
        filter === "uploaded"
            ? null
            : generations.flatMap((g) =>
                  g.items
                      .filter(
                          (item) =>
                              item.state === "queued" ||
                              item.state === "running" ||
                              item.state === "saving",
                      )
                      .map((item) => (
                          <PendingTile
                              key={`${item.taskId}:${item.index}`}
                              state={item.state as PendingTileState}
                              progress={item.progress}
                              step={item.step}
                              steps={item.steps}
                              waiting={item.waiting}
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
                      )),
              );

    return (
        <Box display="flex" flexDirection="column" gap={2} minWidth={0}>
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
                reserve={reserveSet}
                initialPrompt={generatePrompt}
                references={augmentRefs}
                onClose={() => setGenerateOpen(false)}
            />

            {/* Шапка набора */}
            <Box
                sx={(theme) => ({
                    p: 2,
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: reserve
                        ? alpha(theme.palette.warning.main, 0.4)
                        : "divider",
                    bgcolor: reserve
                        ? alpha(theme.palette.warning.main, 0.05)
                        : "background.paper",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                })}
            >
                <Box display="flex" alignItems="center" gap={1}>
                    {reserve && (
                        <Inventory2OutlinedIcon
                            sx={{ color: "warning.main" }}
                        />
                    )}
                    <Box flex={1} minWidth={0}>
                        <StyledTypography
                            variant="h6"
                            fontWeight={800}
                            noWrap
                            title={nameOf(summary)}
                        >
                            {nameOf(summary)}
                        </StyledTypography>
                        {reserve ? (
                            <StyledTypography
                                variant="body2"
                                color="text.secondary"
                            >
                                {t("pages.admin.personas.photos.reserve.hint")}
                            </StyledTypography>
                        ) : (
                            summary.note && (
                                <StyledTypography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {summary.note}
                                </StyledTypography>
                            )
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
                    {/* «Запас» нельзя переименовать или удалить */}
                    {!reserve && (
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
                    )}
                </Box>
                {reserve ? (
                    <StyledTypography variant="subtitle2" fontWeight={700}>
                        {t("pages.admin.personas.photos.photosCount", {
                            count: data?.imageCount ?? summary.imageCount,
                        })}
                    </StyledTypography>
                ) : (
                    <DatasetProgress
                        count={data?.imageCount ?? summary.imageCount}
                    />
                )}
            </Box>

            {error && !data ? (
                <ErrorHandlerElement error={error} reset={() => refetch()} />
            ) : !data ? (
                <LoadingElement />
            ) : allImages.length === 0 && !generating ? (
                <Box display="flex" flexDirection="column" gap={2}>
                    <Box textAlign="center" py={2} color="text.secondary">
                        {reserve ? (
                            <Inventory2OutlinedIcon
                                sx={{ fontSize: 48, color: "text.disabled" }}
                            />
                        ) : (
                            <AddPhotoAlternateOutlinedIcon
                                sx={{ fontSize: 48, color: "text.disabled" }}
                            />
                        )}
                        <StyledTypography
                            variant="h6"
                            fontWeight={700}
                            color="text.primary"
                        >
                            {t(
                                reserve
                                    ? "pages.admin.personas.photos.reserve.emptyTitle"
                                    : "pages.admin.personas.photos.empty.title",
                            )}
                        </StyledTypography>
                        <StyledTypography variant="body2">
                            {t(
                                reserve
                                    ? "pages.admin.personas.photos.reserve.emptyHint"
                                    : "pages.admin.personas.photos.empty.hint",
                            )}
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
                    />
                    <DatasetGenerations
                        kind="caption"
                        generations={captionings}
                        onOpenImage={openImage}
                    />
                    {!reserve && <DatasetTips defaultOpen />}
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
                    />
                    <DatasetGenerations
                        kind="caption"
                        generations={captionings}
                        onOpenImage={openImage}
                    />
                    {!reserve && <DatasetTips />}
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
                    </Box>
                    <DatasetImageGrid
                        images={images}
                        describingIds={describingIds}
                        pending={pendingTiles}
                        sortable={filter === "all"}
                        selected={selected}
                        onToggle={onToggle}
                        onOpen={setViewer}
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
                                loading={move.isPending}
                                onMove={(to) => moveTo([...selected], to)}
                            />
                        }
                    />
                    <DatasetImageViewer
                        personaId={personaId}
                        datasetId={summary.id}
                        images={images}
                        index={viewer}
                        onIndexChange={setViewer}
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
                                    loading={move.isPending}
                                    onMove={(to) => moveTo([image.id], to)}
                                />
                            </>
                        )}
                    />
                </>
            )}
        </Box>
    );
}
