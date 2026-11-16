"use client";

import { useCallback, useState } from "react";
import { Box, Grid } from "@mui/material";
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined";
import AddIcon from "@mui/icons-material/Add";
import {
    closestCenter,
    CollisionDetection,
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    KeyboardSensor,
    MouseSensor,
    pointerWithin,
    TouchSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { DatasetSidebar } from "@/components/persona/photos/DatasetSidebar";
import { DatasetPanel } from "@/components/persona/photos/DatasetPanel";
import { DatasetTips } from "@/components/persona/photos/DatasetTips";
import {
    parseDatasetDropId,
    useDatasetName,
} from "@/components/persona/photos/useDatasetName";
import { usePrompt } from "@/hooks/usePrompt";
import { useDataset, useDatasets } from "@/hooks/tanstack/useDatasets";
import {
    useCreateDataset,
    useMoveDatasetImages,
    useReorderImages,
} from "@/hooks/tanstack/useDatasetMutations";

const SET_PARAM = "set";
const EMPTY = new Set<string>();

/**
 * Если под пальцем/курсором набор в боковой панели — цель он (перенос),
 * иначе ближайшая плитка сетки (порядок).
 */
const collision: CollisionDetection = (args) => {
    const pointer = pointerWithin(args);
    const dataset = pointer.find((c) => parseDatasetDropId(c.id));
    if (dataset) return [dataset];
    return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter(
            (c) => !parseDatasetDropId(c.id),
        ),
    });
};

/**
 * Вкладка «Фото»: наборы слева, выбранный набор справа. Выбор набора — в URL (?set=…).
 * Перетаскивание — здесь: внутри сетки меняет порядок, на набор в боковой панели — переносит
 * фото (все выбранные, если тащим одно из выбранных).
 */
export function PersonaPhotos() {
    const t = useTranslations();
    const nameOf = useDatasetName();
    const persona = useCurrentPersona();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { prompt, promptDialog } = usePrompt();
    const { data: datasets, error, refetch } = useDatasets(persona.id);
    const create = useCreateDataset(persona.id);

    const requested = searchParams.get(SET_PARAM);
    const regular = datasets?.filter((d) => d.kind !== "RESERVE") ?? [];
    const selected =
        datasets?.find((d) => d.id === requested) ??
        regular[0] ??
        datasets?.[0] ??
        null;
    const selectedId = selected?.id ?? null;

    const { data: details } = useDataset(persona.id, selectedId);
    const images = details?.images ?? [];
    const reorder = useReorderImages(persona.id, selectedId ?? "");
    const move = useMoveDatasetImages(persona.id, selectedId ?? "");

    // Выбор фото привязан к набору: сменили набор — выбор пустой
    const [selection, setSelection] = useState<{
        datasetId: string | null;
        ids: Set<string>;
    }>({
        datasetId: null,
        ids: EMPTY,
    });
    const selectedIds =
        selection.datasetId === selectedId ? selection.ids : EMPTY;

    const toggle = useCallback(
        (id: string) =>
            setSelection((prev) => {
                const ids = new Set(
                    prev.datasetId === selectedId ? prev.ids : EMPTY,
                );
                if (ids.has(id)) ids.delete(id);
                else ids.add(id);
                return { datasetId: selectedId, ids };
            }),
        [selectedId],
    );
    const clearSelection = useCallback(
        () => setSelection({ datasetId: selectedId, ids: EMPTY }),
        [selectedId],
    );

    const [dragId, setDragId] = useState<string | null>(null);
    const sensors = useSensors(
        // Мышь — после сдвига на 6px (обычный клик открывает фото)
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        // Палец — после удержания 250ms, иначе мешало бы прокрутке
        useSensor(TouchSensor, {
            activationConstraint: { delay: 250, tolerance: 6 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const draggedIds = (activeId: string) =>
        selectedIds.has(activeId) ? [...selectedIds] : [activeId];

    const handleDragStart = ({ active }: DragStartEvent) =>
        setDragId(String(active.id));

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        setDragId(null);
        if (!over || !selectedId) return;
        const activeId = String(active.id);

        // Бросили на набор — перенос
        const targetId = parseDatasetDropId(over.id);
        if (targetId) {
            const to = datasets?.find((d) => d.id === targetId);
            if (!to || to.id === selectedId) return;
            move.mutate(
                { ids: draggedIds(activeId), to, toName: nameOf(to) },
                { onSuccess: clearSelection },
            );
            return;
        }

        // Внутри сетки — порядок
        if (activeId === over.id) return;
        const from = images.findIndex((i) => i.id === activeId);
        const toIndex = images.findIndex((i) => i.id === over.id);
        if (from < 0 || toIndex < 0) return;
        reorder.mutate(arrayMove(images, from, toIndex));
    };

    const select = (id: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (id) params.set(SET_PARAM, id);
        else params.delete(SET_PARAM);
        const qs = params.toString();
        router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    };

    const handleCreate = async (askName: boolean) => {
        const name = askName
            ? await prompt({
                  title: t("pages.admin.personas.photos.newSet"),
                  label: t("pages.admin.personas.photos.setName"),
                  defaultValue: t("pages.admin.personas.photos.newSet"),
              })
            : t("pages.admin.personas.photos.defaultSetName");
        if (!name?.trim()) return;
        create.mutate(name.trim(), { onSuccess: (d) => select(d.id) });
    };

    if (error && !datasets) {
        return <ErrorHandlerElement error={error} reset={() => refetch()} />;
    }
    if (!datasets) return <LoadingElement />;

    // Обычных наборов нет — сразу предлагаем создать первый (без вопроса об имени).
    // «Запас» при этом уже есть — показываем ссылку на него, если в нём что-то лежит
    if (regular.length === 0 && selected?.kind !== "RESERVE") {
        const reserve = datasets.find((d) => d.kind === "RESERVE");
        return (
            <Box
                flex={1}
                py={6}
                display="flex"
                flexDirection="column"
                alignItems="center"
                gap={1.5}
                textAlign="center"
            >
                <CollectionsOutlinedIcon
                    sx={{ fontSize: 56, color: "text.disabled" }}
                />
                <StyledTypography variant="h6" fontWeight={700}>
                    {t("pages.admin.personas.photos.noSets.title")}
                </StyledTypography>
                <StyledTypography
                    variant="body2"
                    color="text.secondary"
                    maxWidth={420}
                >
                    {t("pages.admin.personas.photos.noSets.hint")}
                </StyledTypography>
                <Box
                    display="flex"
                    gap={1}
                    flexWrap="wrap"
                    justifyContent="center"
                    mt={1}
                >
                    <StyledButton
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => handleCreate(false)}
                        loading={create.isPending}
                    >
                        {t("pages.admin.personas.photos.noSets.create")}
                    </StyledButton>
                    {reserve && reserve.imageCount > 0 && (
                        <StyledButton
                            variant="outlined"
                            onClick={() => select(reserve.id)}
                        >
                            {`${nameOf(reserve)} · ${reserve.imageCount}`}
                        </StyledButton>
                    )}
                </Box>
                <Box width="100%" maxWidth={520} mt={2} textAlign="left">
                    <DatasetTips defaultOpen />
                </Box>
            </Box>
        );
    }

    const dragged = dragId ? images.find((i) => i.id === dragId) : undefined;
    const dragCount = dragId ? draggedIds(dragId).length : 0;

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={collision}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setDragId(null)}
        >
            {promptDialog}
            <Grid container spacing={2} columns={{ xs: 1, md: 12 }}>
                <Grid size={{ xs: 1, md: 3, xl: 2 }}>
                    <Box sx={{ position: { md: "sticky" }, top: { md: 16 } }}>
                        <DatasetSidebar
                            datasets={datasets}
                            selectedId={selectedId}
                            onSelect={select}
                            onCreate={() => handleCreate(true)}
                            creating={create.isPending}
                        />
                    </Box>
                </Grid>
                <Grid size={{ xs: 1, md: 9, xl: 10 }}>
                    {selected && (
                        <DatasetPanel
                            key={selected.id}
                            personaId={persona.id}
                            summary={selected}
                            datasets={datasets}
                            selected={selectedIds}
                            onToggle={toggle}
                            onClearSelection={clearSelection}
                            onDeleted={() => select(null)}
                        />
                    )}
                </Grid>
            </Grid>

            {/* То, что «в руке» при перетаскивании: фото + счётчик, если тащим несколько */}
            <DragOverlay dropAnimation={null}>
                {dragged && (
                    <Box
                        sx={{
                            position: "relative",
                            width: 96,
                            height: 96,
                            borderRadius: 2,
                            overflow: "visible",
                            boxShadow: 8,
                            cursor: "grabbing",
                            transform: "rotate(-3deg)",
                        }}
                    >
                        <Box
                            component="img"
                            src={(dragged.train ?? dragged.original).url}
                            alt=""
                            sx={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                borderRadius: 2,
                                display: "block",
                            }}
                        />
                        {dragCount > 1 && (
                            <Box
                                sx={{
                                    position: "absolute",
                                    top: -8,
                                    right: -8,
                                    minWidth: 26,
                                    height: 26,
                                    px: 0.75,
                                    borderRadius: 13,
                                    bgcolor: "primary.main",
                                    color: "primary.contrastText",
                                    display: "grid",
                                    placeItems: "center",
                                    typography: "caption",
                                    fontWeight: 800,
                                    boxShadow: 2,
                                }}
                            >
                                {dragCount}
                            </Box>
                        )}
                    </Box>
                )}
            </DragOverlay>
        </DndContext>
    );
}
