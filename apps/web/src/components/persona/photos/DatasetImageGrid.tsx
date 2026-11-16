"use client";

import { Box } from "@mui/material";
import {
    closestCenter,
    DndContext,
    DragEndEvent,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    arrayMove,
    rectSortingStrategy,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DatasetImageDto } from "@myorg/shared/dto";
import { DatasetImageTile } from "@/components/persona/photos/DatasetImageTile";

interface GridProps {
    images: DatasetImageDto[];
    selected: Set<string>;
    onToggle: (id: string) => void;
    onOpen: (index: number) => void;
    onReorder: (ordered: DatasetImageDto[]) => void;
}

function SortableTile({
    image,
    index,
    selected,
    selectionMode,
    onToggle,
    onOpen,
}: {
    image: DatasetImageDto;
    index: number;
    selected: boolean;
    selectionMode: boolean;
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
    } = useSortable({ id: image.id });

    return (
        <DatasetImageTile
            ref={setNodeRef}
            image={image}
            selected={selected}
            selectionMode={selectionMode}
            dragging={isDragging}
            onToggle={() => onToggle(image.id)}
            onOpen={() => onOpen(index)}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            {...attributes}
            {...listeners}
        />
    );
}

/**
 * Сетка фото с сортировкой перетаскиванием.
 * Мышь — после сдвига на 6px (обычный клик открывает фото),
 * палец — после удержания 250ms (иначе мешало бы прокрутке), клавиатура — пробел + стрелки.
 */
export function DatasetImageGrid({
    images,
    selected,
    onToggle,
    onOpen,
    onReorder,
}: GridProps) {
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
        useSensor(TouchSensor, {
            activationConstraint: { delay: 250, tolerance: 6 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        const from = images.findIndex((i) => i.id === active.id);
        const to = images.findIndex((i) => i.id === over.id);
        if (from < 0 || to < 0) return;
        onReorder(arrayMove(images, from, to));
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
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
                    {images.map((image, index) => (
                        <SortableTile
                            key={image.id}
                            image={image}
                            index={index}
                            selected={selected.has(image.id)}
                            selectionMode={selected.size > 0}
                            onToggle={onToggle}
                            onOpen={onOpen}
                        />
                    ))}
                </Box>
            </SortableContext>
        </DndContext>
    );
}
