"use client";

import { useCallback, useState } from "react";
import { Box, ListItemIcon } from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import LoadingElement from "@/components/feedback/LoadingElement";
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
import { useConfirm } from "@/hooks/useConfirm";
import { usePrompt } from "@/hooks/usePrompt";
import { useDataset } from "@/hooks/tanstack/useDatasets";
import {
    useDeleteDataset,
    useDeleteDatasetImages,
    useRenameDataset,
    useReorderImages,
} from "@/hooks/tanstack/useDatasetMutations";

interface Props {
    personaId: string;
    summary: PersonaDatasetDto;
    onDeleted: () => void;
}

export function DatasetPanel({ personaId, summary, onDeleted }: Props) {
    const t = useTranslations();
    const { data, error, refetch } = useDataset(personaId, summary.id);
    const { confirm, confirmDialog } = useConfirm();
    const { prompt, promptDialog } = usePrompt();
    const rename = useRenameDataset(personaId);
    const removeSet = useDeleteDataset(personaId);
    const reorder = useReorderImages(personaId, summary.id);
    const removeImages = useDeleteDatasetImages(personaId, summary.id);

    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [viewer, setViewer] = useState<number | null>(null);

    const toggle = useCallback((id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const handleRename = async () => {
        setAnchor(null);
        const name = await prompt({
            title: t("pages.admin.personas.photos.rename"),
            label: t("pages.admin.personas.photos.setName"),
            defaultValue: summary.name,
        });
        if (name?.trim() && name.trim() !== summary.name) {
            rename.mutate({ dataset: data ?? summary, name: name.trim() });
        }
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
        removeImages.mutate(ids, { onSuccess: () => setSelected(new Set()) });
    };

    const images = data?.images ?? [];

    return (
        <Box display="flex" flexDirection="column" gap={2} minWidth={0}>
            {confirmDialog}
            {promptDialog}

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
                        <StyledMenuItem onClick={handleRename}>
                            <ListItemIcon>
                                <EditOutlinedIcon fontSize="small" />
                            </ListItemIcon>
                            {t("pages.admin.personas.photos.rename")}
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
                </Box>
                <DatasetProgress
                    count={data?.imageCount ?? summary.imageCount}
                />
            </Box>

            {error && !data ? (
                <ErrorHandlerElement error={error} reset={() => refetch()} />
            ) : !data ? (
                <LoadingElement />
            ) : images.length === 0 ? (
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
                    <DatasetTips defaultOpen />
                </Box>
            ) : (
                <>
                    <DatasetUploader
                        personaId={personaId}
                        datasetId={summary.id}
                    />
                    <DatasetTips />
                    <StyledTypography variant="caption" color="text.disabled">
                        {t("pages.admin.personas.photos.drag")}
                    </StyledTypography>
                    <DatasetImageGrid
                        images={images}
                        selected={selected}
                        onToggle={toggle}
                        onOpen={setViewer}
                        onReorder={(ordered) => reorder.mutate(ordered)}
                    />
                    <DatasetSelectionBar
                        count={selected.size}
                        loading={removeImages.isPending}
                        onDelete={handleDeleteSelected}
                        onClear={() => setSelected(new Set())}
                    />
                    <DatasetImageViewer
                        personaId={personaId}
                        datasetId={summary.id}
                        images={images}
                        index={viewer}
                        onIndexChange={setViewer}
                    />
                </>
            )}
        </Box>
    );
}
