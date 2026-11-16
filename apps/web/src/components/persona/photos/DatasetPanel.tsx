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
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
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

    const images = data?.images ?? [];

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
            ) : images.length === 0 ? (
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
                    {!reserve && <DatasetTips defaultOpen />}
                </Box>
            ) : (
                <>
                    <DatasetUploader
                        personaId={personaId}
                        datasetId={summary.id}
                    />
                    {!reserve && <DatasetTips />}
                    <StyledTypography variant="caption" color="text.disabled">
                        {t("pages.admin.personas.photos.drag")}
                    </StyledTypography>
                    <DatasetImageGrid
                        images={images}
                        selected={selected}
                        onToggle={onToggle}
                        onOpen={setViewer}
                    />
                    <DatasetSelectionBar
                        count={selected.size}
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
                        renderMove={(image) => (
                            <>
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
