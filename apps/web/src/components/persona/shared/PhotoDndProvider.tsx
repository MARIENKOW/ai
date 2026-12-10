"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { Box } from "@mui/material";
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
    UniqueIdentifier,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
    parseDatasetDropId,
    PhotoDragData,
    SHARED_DROP_ID,
} from "@/components/persona/photos/dropIds";

type DropHandler = (event: DragEndEvent) => void;

/**
 * Своё состояние перетаскивания — меняется только в начале и в конце броска
 * (useDndContext меняется на каждое движение мыши — читать его в больших компонентах дорого)
 */
interface PhotoDndState {
    /** Что тащим сейчас (null — ничего) */
    drag: PhotoDragData | null;
    /** Открыта страница, которая принимает фото (вкладка «Фото» персоны) */
    accepting: boolean;
    register: (handler: DropHandler | null) => void;
}

const PhotoDndContext = createContext<PhotoDndState>({
    drag: null,
    accepting: false,
    register: () => {},
});

/** Набор в боковой панели или «Общая папка» — цели переноса, а не плитки сетки */
const isDropZone = (id: UniqueIdentifier) =>
    !!parseDatasetDropId(id) || id === SHARED_DROP_ID;

/**
 * Если под пальцем/курсором набор или общая папка — цель они (перенос),
 * иначе ближайшая плитка сетки (порядок).
 */
const collision: CollisionDetection = (args) => {
    const zone = pointerWithin(args).find((c) => isDropZone(c.id));
    if (zone) return [zone];
    return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter(
            (c) => !isDropZone(c.id),
        ),
    });
};

/**
 * Перетаскивание фото на страницах персон: общая папка (плашка над страницей) и вкладка «Фото»
 * в одном контексте — фото переносятся из набора в папку и обратно, в том числе между персонами.
 * Что делать с броском, решает страница, которая это умеет (usePhotoDropHandler).
 */
export function PhotoDndProvider({ children }: { children: React.ReactNode }) {
    const handler = useRef<DropHandler | null>(null);
    const [accepting, setAccepting] = useState(false);
    const register = useCallback((next: DropHandler | null) => {
        handler.current = next;
        setAccepting(!!next);
    }, []);
    const [drag, setDrag] = useState<PhotoDragData | null>(null);
    const state = useMemo(
        () => ({ drag, accepting, register }),
        [drag, accepting, register],
    );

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

    const handleDragStart = ({ active }: DragStartEvent) =>
        setDrag((active.data.current as PhotoDragData | undefined) ?? null);

    const handleDragEnd = (event: DragEndEvent) => {
        setDrag(null);
        handler.current?.(event);
    };

    return (
        <PhotoDndContext.Provider value={state}>
            <DndContext
                sensors={sensors}
                collisionDetection={collision}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setDrag(null)}
            >
                {children}

                {/* То, что «в руке»: фото + счётчик, если тащим несколько */}
                <DragOverlay dropAnimation={null}>
                    {drag && <DragPreview drag={drag} />}
                </DragOverlay>
            </DndContext>
        </PhotoDndContext.Provider>
    );
}

/** Что тащим сейчас (null — ничего); меняется только в начале и в конце броска */
export const usePhotoDrag = () => useContext(PhotoDndContext).drag;

/** Есть ли куда бросить фото (иначе — подсказать, где это можно) */
export const usePhotoDropAccepting = () =>
    useContext(PhotoDndContext).accepting;

/**
 * Страница принимает броски фото (вкладка «Фото»): пока она открыта — её обработчик.
 * Регистрируется один раз; бросок всегда получает свежий обработчик (latest ref)
 */
export function usePhotoDropHandler(onDrop: DropHandler) {
    const { register } = useContext(PhotoDndContext);
    const latest = useRef(onDrop);
    useEffect(() => {
        latest.current = onDrop;
    });
    useEffect(() => {
        register((event) => latest.current(event));
        return () => register(null);
    }, [register]);
}

function DragPreview({ drag }: { drag: PhotoDragData }) {
    const count = drag.ids.length;
    return (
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
                src={drag.image.url}
                alt=""
                sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: 2,
                    display: "block",
                }}
            />
            {count > 1 && (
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
                    {count}
                </Box>
            )}
        </Box>
    );
}
