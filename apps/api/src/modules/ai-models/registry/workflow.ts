import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";
import {
    ModelDefinition,
    WorkflowParam,
} from "@/modules/ai-models/registry/types";

export type WorkflowValues = Partial<Record<WorkflowParam, string | number>>;

/**
 * Проверка привязки при старте: каждая ссылка указывает на существующую ноду и её вход.
 * Ошибка в реестре должна ронять запуск, а не всплывать посреди генерации.
 */
export function assertWorkflowBindings(model: ModelDefinition): void {
    const wf = model.workflow;
    if (!wf) return;
    if (wf.describeTasks && !wf.inputs.task) {
        throw new Error(
            `Реестр моделей: ${model.id} — есть describeTasks, но параметр task не привязан`,
        );
    }
    for (const [param, ref] of Object.entries(wf.inputs)) {
        const node = wf.api[ref.node];
        if (!node) {
            throw new Error(
                `Реестр моделей: ${model.id} — параметр ${param} ссылается на ноду ${ref.node}, её нет в воркфлоу`,
            );
        }
        if (!(ref.input in node.inputs)) {
            throw new Error(
                `Реестр моделей: ${model.id} — у ноды ${ref.node} (${node.class_type}) нет входа ${ref.input} для ${param}`,
            );
        }
    }
}

/** Копия воркфлоу модели с нашими значениями (неуказанные — как в файле) */
export function buildWorkflow(
    model: ModelDefinition,
    values: WorkflowValues,
): ComfyWorkflow {
    const wf = model.workflow;
    if (!wf) {
        throw new Error(`Модель ${model.id} не подключена к ComfyUI`);
    }
    const api = structuredClone(wf.api);
    for (const [param, value] of Object.entries(values)) {
        if (value === undefined) continue;
        const ref = wf.inputs[param as WorkflowParam];
        if (!ref) {
            throw new Error(
                `Модель ${model.id}: параметр ${param} не привязан к воркфлоу`,
            );
        }
        api[ref.node].inputs[ref.input] = value;
    }
    return api;
}
