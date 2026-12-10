"use client";

import { useState, useSyncExternalStore } from "react";
import { Box, Collapse } from "@mui/material";
import { alpha } from "@mui/material/styles";
import FolderSharedOutlinedIcon from "@mui/icons-material/FolderSharedOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { DatasetImageDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { DatasetImageTile } from "@/components/persona/photos/DatasetImageTile";
import { DatasetImageViewer } from "@/components/persona/photos/DatasetImageViewer";
import { MoveToMenu } from "@/components/persona/photos/MoveToMenu";
import {
    PhotoDragData,
    SHARED_DROP_ID,
} from "@/components/persona/photos/dropIds";
import { useConfirm } from "@/hooks/useConfirm";
import { useDatasets } from "@/hooks/tanstack/useDatasets";
import {
    usePhotoDrag,
    usePhotoDropAccepting,
} from "@/components/persona/shared/PhotoDndProvider";
import {
    useDeleteSharedPhotos,
    useMoveFromShared,
    useSharedPhotos,
} from "@/hooks/tanstack/useSharedPhotos";

// ── Развёрнута ли папка — в этом браузере ───────────────────────────────────

const OPEN_KEY = "ai.sharedPhotosOpen";
const openListeners = new Set<() => void>();
let openCache: boolean | null = null;

function readOpen(): boolean {
    if (openCache !== null) return openCache;
    try {
        openCache = localStorage.getItem(OPEN_KEY) === "1";
    } catch {
        openCache = false;
    }
    return openCache;
}

function setOpen(open: boolean) {
    openCache = open;
    try {
        localStorage.setItem(OPEN_KEY, open ? "1" : "0");
    } catch {
        /* приватный режим / нет места — живём без сохранения */
    }
    openListeners.forEach((l) => l());
}

const subscribeOpen = (listener: () => void) => {
    openListeners.add(listener);
    return () => openListeners.delete(listener);
};

/**
 * «Общая папка» над страницами персон: фото без персоны (буфер между персонами, временные).
 * Плашка — цель для фото из набора; развёрнутая — сетка фото: перетащить на набор, выбрать
 * несколько, открыть, переместить в набор открытой персоны, удалить.
 */
export function SharedPhotosBar() {
    const t = useTranslations();
    const params = useParams<{ id?: string }>();
    // На странице персоны — её наборы для «Переместить в…»; на списке персон — некуда
    const personaId = typeof params.id === "string" ? params.id : "";
    const { data: datasets } = useDatasets(personaId, !!personaId);
    const { data } = useSharedPhotos();
    const images = data?.images ?? [];
    const expanded =
        useSyncExternalStore(subscribeOpen, readOpen, () => false) &&
        images.length > 0;

    // Выбор — только среди тех, что ещё в папке (перенесли / удалили — выпадают сами)
    const [picked, setPicked] = useState<Set<string>>(new Set());
    const selected = new Set(
        images.filter((i) => picked.has(i.id)).map((i) => i.id),
    );
    const toggle = (id: string) =>
        setPicked((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    const clear = () => setPicked(new Set());

    const [viewer, setViewer] = useState<number | null>(null);
    const { confirm, confirmDialog } = useConfirm();
    const remove = useDeleteSharedPhotos();
    const move = useMoveFromShared();
    const targets = datasets ?? [];

    const handleDelete = async () => {
        const ids = [...selected];
        const ok = await confirm({
            title: t("pages.admin.personas.photos.selection.deleteTitle", {
                count: ids.length,
            }),
        });
        if (ok) remove.mutate(ids, { onSuccess: clear });
    };

    return (
        <SharedDropArea
            count={images.length}
            expanded={expanded}
            onToggle={() => setOpen(!expanded)}
        >
            {confirmDialog}
            <Collapse in={expanded} unmountOnExit>
                <Box
                    px={1}
                    pb={1}
                    display="flex"
                    flexDirection="column"
                    gap={1}
                >
                    {selected.size > 0 && (
                        <Box
                            display="flex"
                            alignItems="center"
                            gap={1}
                            flexWrap="wrap"
                        >
                            <StyledTypography
                                variant="body2"
                                fontWeight={700}
                                mr="auto"
                            >
                                {t(
                                    "pages.admin.personas.photos.selection.selected",
                                    { count: selected.size },
                                )}
                            </StyledTypography>
                            {targets.length > 0 && (
                                <MoveToMenu
                                    datasets={targets}
                                    loading={move.isPending}
                                    onMove={(to) =>
                                        move.mutate(
                                            { ids: [...selected], to },
                                            { onSuccess: clear },
                                        )
                                    }
                                />
                            )}
                            <StyledButton
                                size="small"
                                color="error"
                                variant="outlined"
                                startIcon={<DeleteOutlineIcon />}
                                onClick={handleDelete}
                                loading={remove.isPending}
                            >
                                {t(
                                    "pages.admin.personas.photos.selection.delete",
                                )}
                            </StyledButton>
                            <StyledButton
                                size="small"
                                variant="text"
                                onClick={clear}
                            >
                                {t(
                                    "pages.admin.personas.photos.selection.clear",
                                )}
                            </StyledButton>
                        </Box>
                    )}
                    <Box
                        sx={{
                            display: "grid",
                            gap: 1,
                            gridTemplateColumns: {
                                xs: "repeat(4, 1fr)",
                                sm: "repeat(6, 1fr)",
                                md: "repeat(8, 1fr)",
                                lg: "repeat(10, 1fr)",
                                xl: "repeat(12, 1fr)",
                            },
                            // Около двух рядов — дальше прокрутка внутри, страница не уезжает
                            maxHeight: { xs: 220, md: 280 },
                            overflowY: "auto",
                        }}
                    >
                        {images.map((image, index) => (
                            <SharedTile
                                key={image.id}
                                image={image}
                                selected={selected.has(image.id)}
                                selectionMode={selected.size > 0}
                                dragIds={
                                    selected.has(image.id)
                                        ? [...selected]
                                        : [image.id]
                                }
                                onToggle={() => toggle(image.id)}
                                onOpen={() => setViewer(index)}
                            />
                        ))}
                    </Box>
                </Box>
            </Collapse>

            <DatasetImageViewer
                personaId={personaId}
                datasetId=""
                images={images}
                index={viewer}
                onIndexChange={setViewer}
                shared={{
                    onDelete: (id) => remove.mutate([id]),
                    deleting: remove.isPending,
                }}
                renderMove={
                    targets.length > 0
                        ? (image) => (
                              <MoveToMenu
                                  datasets={targets}
                                  size="medium"
                                  fullWidth
                                  loading={move.isPending}
                                  onMove={(to) =>
                                      move.mutate({ ids: [image.id], to })
                                  }
                              />
                          )
                        : undefined
                }
            />
        </SharedDropArea>
    );
}

/** Фото общей папки: перетащить на набор (выбранные — пачкой), клик — открыть, галочка — выбрать */
function SharedTile({
    image,
    dragIds,
    ...props
}: {
    image: DatasetImageDto;
    dragIds: string[];
    selected: boolean;
    selectionMode: boolean;
    onToggle: () => void;
    onOpen: () => void;
}) {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        // Свой префикс — не путать с плитками сетки набора
        id: `shared:${image.id}`,
        data: {
            from: "shared",
            ids: dragIds,
            image: image.train ?? image.original,
        } satisfies PhotoDragData,
    });
    return (
        <DatasetImageTile
            ref={setNodeRef}
            image={image}
            dragging={isDragging}
            style={{ opacity: isDragging ? 0.35 : undefined }}
            {...props}
            {...attributes}
            {...listeners}
        />
    );
}

/**
 * Плашка папки — цель для фото из набора. Отдельной обёрткой: при наведении перерисовывается
 * только шапка, сетка фото (children) — нет
 */
function SharedDropArea({
    count,
    expanded,
    onToggle,
    children,
}: {
    count: number;
    expanded: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}) {
    const t = useTranslations();
    const dragFrom = usePhotoDrag()?.from;
    // Своё фото в себя не бросаем
    const { setNodeRef, isOver } = useDroppable({
        id: SHARED_DROP_ID,
        disabled: dragFrom === "shared",
    });
    const canDrop = dragFrom === "dataset";
    // Тащим фото из папки, а наборов на странице нет — подсказываем, где их бросить
    const accepting = usePhotoDropAccepting();
    const noTarget = dragFrom === "shared" && !accepting;

    const hint = isOver
        ? t("pages.admin.personas.sharedPhotos.dropHere")
        : noTarget
          ? t("pages.admin.personas.sharedPhotos.openPhotosTab")
          : canDrop
            ? t("pages.admin.personas.sharedPhotos.dragHere")
            : count > 0
              ? t("pages.admin.personas.photos.photosCount", { count })
              : t("pages.admin.personas.sharedPhotos.empty");

    return (
        <Box
            ref={setNodeRef}
            sx={(theme) => ({
                borderRadius: 2,
                border: "1px solid",
                borderStyle: canDrop ? "dashed" : "solid",
                borderColor: isOver || canDrop ? "primary.main" : "divider",
                bgcolor: isOver
                    ? alpha(theme.palette.primary.main, 0.12)
                    : "background.paper",
                transition: "all 0.15s",
            })}
        >
            <Box display="flex" alignItems="center" gap={1.25} p={0.75} pr={1}>
                <Box
                    sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 1.5,
                        flexShrink: 0,
                        display: "grid",
                        placeItems: "center",
                        bgcolor: "action.hover",
                        color: isOver ? "primary.main" : "text.secondary",
                    }}
                >
                    <FolderSharedOutlinedIcon fontSize="small" />
                </Box>
                <Box flex={1} minWidth={0}>
                    <StyledTypography variant="body2" fontWeight={700} noWrap>
                        {t("pages.admin.personas.sharedPhotos.title")}
                    </StyledTypography>
                    <StyledTypography
                        variant="caption"
                        color={
                            isOver
                                ? "primary.main"
                                : noTarget
                                  ? "warning.main"
                                  : "text.secondary"
                        }
                        fontWeight={isOver || noTarget ? 700 : 400}
                        noWrap
                        display="block"
                    >
                        {hint}
                    </StyledTypography>
                </Box>
                {count > 0 && (
                    <StyledTooltip
                        title={t(
                            expanded
                                ? "pages.admin.personas.sharedPhotos.collapse"
                                : "pages.admin.personas.sharedPhotos.expand",
                        )}
                    >
                        <StyledIconButton size="small" onClick={onToggle}>
                            <ExpandMoreIcon
                                sx={{
                                    transform: expanded
                                        ? "rotate(180deg)"
                                        : "none",
                                    transition: "transform 0.2s",
                                }}
                            />
                        </StyledIconButton>
                    </StyledTooltip>
                )}
            </Box>
            {children}
        </Box>
    );
}
