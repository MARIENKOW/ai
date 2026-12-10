"use client";

import { Box } from "@mui/material";
import {
    rectSortingStrategy,
    SortableContext,
    useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DatasetImageDto } from "@myorg/shared/dto";
import { DatasetImageTile } from "@/components/persona/photos/DatasetImageTile";
import { PhotoDragData } from "@/components/persona/photos/dropIds";

interface GridProps {
    images: DatasetImageDto[];
    /** Плитки-заготовки (идёт генерация) — в конце сетки (pendingFirst — в начале) */
    pending?: React.ReactNode;
    /** «Сначала новые»: заготовки — перед фото (готовое встаёт на их место) */
    pendingFirst?: boolean;
    /** false — перетаскивать можно только на набор в панели, порядок не меняется (включён фильтр) */
    sortable?: boolean;
    selected: Set<string>;
    /** Фото, которые сейчас подписываются («Подписать фото») — индикатор на плитке */
    describingIds?: Set<string>;
    onToggle: (id: string) => void;
    onOpen: (index: number) => void;
}

function SortableTile({
    image,
    index,
    dragIds,
    selected,
    selectionMode,
    sortable,
    describing,
    onToggle,
    onOpen,
}: {
    image: DatasetImageDto;
    index: number;
    /** Что переносим, если тащить эту плитку (выбранные — пачкой) */
    dragIds: string[];
    describing: boolean;
    selected: boolean;
    selectionMode: boolean;
    sortable: boolean;
    onToggle: (id: string) => void;
    onOpen: (index: number) => void;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: image.id,
        data: {
            from: "dataset",
            ids: dragIds,
            image: image.train ?? image.original,
        } satisfies PhotoDragData,
        // При фильтре плитки не принимают «бросок» — порядок частичного списка не трогаем
        disabled: { draggable: false, droppable: !sortable },
    });

    return (
        <DatasetImageTile
            ref={setNodeRef}
            image={image}
            selected={selected}
            selectionMode={selectionMode}
            dragging={isDragging}
            describing={describing}
            onToggle={() => onToggle(image.id)}
            onOpen={() => onOpen(index)}
            // Пока тащим — на месте плитки полупрозрачный «след», саму плитку рисует DragOverlay
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
                opacity: isDragging ? 0.35 : undefined,
            }}
            {...attributes}
            {...listeners}
        />
    );
}

/**
 * Сетка фото. Перетаскивание (DndContext) — уровнем выше, в PersonaPhotos:
 * так фото можно бросить и в сетку (порядок), и на набор в боковой панели (перенос).
 */
export function DatasetImageGrid({
    images,
    pending,
    pendingFirst = false,
    sortable = true,
    selected,
    describingIds,
    onToggle,
    onOpen,
}: GridProps) {
    return (
        <SortableContext
            items={images.map((i) => i.id)}
            strategy={rectSortingStrategy}
        >
            <Box
                sx={{
                    display: "grid",
                    gap: 1,
                    gridTemplateColumns: {
                        xs: "repeat(3, 1fr)",
                        sm: "repeat(4, 1fr)",
                        md: "repeat(5, 1fr)",
                        xl: "repeat(7, 1fr)",
                    },
                }}
            >
                {pendingFirst && pending}
                {images.map((image, index) => (
                    <SortableTile
                        key={image.id}
                        image={image}
                        index={index}
                        dragIds={
                            selected.has(image.id) ? [...selected] : [image.id]
                        }
                        selected={selected.has(image.id)}
                        selectionMode={selected.size > 0}
                        sortable={sortable}
                        describing={describingIds?.has(image.id) ?? false}
                        onToggle={onToggle}
                        onOpen={onOpen}
                    />
                ))}
                {!pendingFirst && pending}
            </Box>
        </SortableContext>
    );
}
