"use client";

import { useCallback, useState } from "react";
import { Box, Grid } from "@mui/material";
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined";
import AddIcon from "@mui/icons-material/Add";
import { DragEndEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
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
    PhotoDragData,
    SHARED_DROP_ID,
} from "@/components/persona/photos/dropIds";
import { usePhotoDropHandler } from "@/components/persona/shared/PhotoDndProvider";
import { useMoveFromShared } from "@/hooks/tanstack/useSharedPhotos";
import { usePhotoSort } from "@/components/persona/photos/photoSort";
import { usePrompt } from "@/hooks/usePrompt";
import { useDataset, useDatasets } from "@/hooks/tanstack/useDatasets";
import {
    useCreateDataset,
    useMoveDatasetImages,
    useMoveToShared,
    useReorderImages,
} from "@/hooks/tanstack/useDatasetMutations";

const SET_PARAM = "set";
const EMPTY = new Set<string>();

/**
 * Вкладка «Фото»: наборы слева, выбранный набор справа. Выбор набора — в URL (?set=…).
 * Броски фото (контекст перетаскивания — PhotoDndProvider на всех страницах персон):
 * внутри сетки — порядок; на набор в боковой панели — перенос (все выбранные, если тащим одно
 * из выбранных); на «Общую папку» — туда; из общей папки — на набор или в сетку открытого набора.
 */
export function PersonaPhotos() {
    const t = useTranslations();
    const persona = useCurrentPersona();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { prompt, promptDialog } = usePrompt();
    const { data: datasets, error, refetch } = useDatasets(persona.id);
    const create = useCreateDataset(persona.id);

    const requested = searchParams.get(SET_PARAM);
    const selected =
        datasets?.find((d) => d.id === requested) ?? datasets?.[0] ?? null;
    const selectedId = selected?.id ?? null;

    const { data: details } = useDataset(persona.id, selectedId);
    const images = details?.images ?? [];
    const reorder = useReorderImages(persona.id, selectedId ?? "");
    const move = useMoveDatasetImages(persona.id, selectedId ?? "");
    const toShared = useMoveToShared(persona.id, selectedId ?? "");
    const fromShared = useMoveFromShared();
    const sort = usePhotoSort();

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

    const handleDrop = ({ active, over }: DragEndEvent) => {
        const drag = active.data.current as PhotoDragData | undefined;
        if (!over || !drag || !selectedId) return;
        const targetId = parseDatasetDropId(over.id);
        const target = targetId
            ? datasets?.find((d) => d.id === targetId)
            : undefined;

        // Из общей папки: на набор в панели или на область открытого набора
        if (drag.from === "shared") {
            if (target) fromShared.mutate({ ids: drag.ids, to: target });
            return;
        }

        // В общую папку
        if (over.id === SHARED_DROP_ID) {
            toShared.mutate(drag.ids, { onSuccess: clearSelection });
            return;
        }

        // Бросили на другой набор — перенос
        if (targetId) {
            if (!target || target.id === selectedId) return;
            move.mutate(
                { ids: drag.ids, to: target, toName: target.name },
                { onSuccess: clearSelection },
            );
            return;
        }

        // Внутри сетки — порядок. «Сначала новые» показывает набор наоборот:
        // двигаем в показанном порядке и сохраняем развёрнутым обратно
        const activeId = String(active.id);
        if (activeId === over.id) return;
        const shown = sort === "newest" ? [...images].reverse() : images;
        const from = shown.findIndex((i) => i.id === activeId);
        const toIndex = shown.findIndex((i) => i.id === over.id);
        if (from < 0 || toIndex < 0) return;
        const moved = arrayMove(shown, from, toIndex);
        reorder.mutate(sort === "newest" ? moved.reverse() : moved);
    };
    usePhotoDropHandler(handleDrop);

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

    // Наборов нет — сразу предлагаем создать первый (без вопроса об имени)
    if (datasets.length === 0) {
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
                </Box>
                <Box width="100%" maxWidth={520} mt={2} textAlign="left">
                    <DatasetTips defaultOpen />
                </Box>
            </Box>
        );
    }

    return (
        <>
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
        </>
    );
}
