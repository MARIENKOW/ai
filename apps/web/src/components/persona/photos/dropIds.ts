/** id droppable-цели набора в боковой панели */
export const datasetDropId = (id: string) => `dataset:${id}`;
/** id droppable-цели открытого набора (вся его область — для фото из общей папки) */
export const datasetPanelDropId = (id: string) => `dataset-panel:${id}`;
/** Набор, на который бросили (панель слева или область открытого набора), иначе null */
export const parseDatasetDropId = (id: string | number | undefined | null) => {
    if (typeof id !== "string") return null;
    const prefix = ["dataset:", "dataset-panel:"].find((p) => id.startsWith(p));
    return prefix ? id.slice(prefix.length) : null;
};

/** id droppable-цели «Общая папка» (плашка над страницей) */
export const SHARED_DROP_ID = "shared-photos";

/**
 * Что тащим (data у draggable): фото набора или общей папки; ids — все, что переносим
 * (выбранные, если тащим одно из выбранных), image — для картинки «в руке»
 */
export interface PhotoDragData {
    from: "dataset" | "shared";
    ids: string[];
    image: { url: string };
}
