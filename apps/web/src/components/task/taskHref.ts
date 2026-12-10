import { TaskDto } from "@myorg/shared/dto";
import { personaTabHref } from "@/components/persona/PersonaTabs";

/**
 * Где задача видна на сайте — туда ведут уведомления и индикатор в шапке (отдельной страницы
 * «Задачи» нет). Генерация / подписи в набор — набор персоны; openDrawer — сразу с открытой
 * шторкой запусков. Обучение LoRA — вкладка «LoRA» (?lora=). Остальное по персоне — её страница;
 * без персоны — некуда (null).
 */
export function taskHref(task: TaskDto, openDrawer: boolean): string | null {
    const datasetId = (task.params as { datasetId?: unknown } | null)
        ?.datasetId;
    if (!task.persona) return null;
    // Обучение LoRA — вкладка «LoRA» персоны, сразу на нужной карточке
    if (task.type === "TRAIN_LORA") {
        const loraId = (task.params as { loraId?: unknown } | null)?.loraId;
        const base = personaTabHref(task.persona.id, "loras");
        return typeof loraId === "string" ? `${base}?lora=${loraId}` : base;
    }
    const inDataset =
        (task.type === "GENERATE_DATASET_IMAGES" ||
            task.type === "DESCRIBE_DATASET_IMAGES") &&
        typeof datasetId === "string";
    if (!inDataset) return personaTabHref(task.persona.id);
    const drawer =
        task.type === "DESCRIBE_DATASET_IMAGES" ? "captioning" : "generation";
    return `${personaTabHref(task.persona.id, "photos")}?set=${datasetId}${openDrawer ? `&${drawer}=open` : ""}`;
}
