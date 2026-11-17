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
    if (wf.references) {
        const { loadNode, target } = wf.references;
        if (wf.api[loadNode]?.class_type !== "LoadImage") {
            throw new Error(
                `Реестр моделей: ${model.id} — references.loadNode ${loadNode} не Load Image`,
            );
        }
        const first = wf.api[target.node]?.inputs[target.input(0)];
        if (!Array.isArray(first) || first[0] !== loadNode) {
            throw new Error(
                `Реестр моделей: ${model.id} — вход ${target.node}.${target.input(0)} не подключён к ${loadNode}`,
            );
        }
    }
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

/** Только параметры, которые модель привязала (у правки по фото нет размера и т.п.) */
export function boundValues(
    model: ModelDefinition,
    values: WorkflowValues,
): WorkflowValues {
    const inputs = model.workflow?.inputs ?? {};
    return Object.fromEntries(
        Object.entries(values).filter(([param]) => param in inputs),
    );
}

/**
 * Копия воркфлоу модели с нашими значениями (неуказанные — как в файле).
 * references — имена фото, загруженных в ComfyUI (/upload/image), для моделей правки.
 */
export function buildWorkflow(
    model: ModelDefinition,
    values: WorkflowValues,
    references: string[] = [],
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
    if (references.length > 0) {
        const spec = wf.references;
        if (!spec) {
            throw new Error(`Модель ${model.id} не принимает фото-референсы`);
        }
        if (references.length > spec.max) {
            throw new Error(
                `Модель ${model.id}: не больше ${spec.max} референсов`,
            );
        }
        const load = api[spec.loadNode];
        references.forEach((name, index) => {
            if (index === 0) {
                load.inputs.image = name;
                return;
            }
            // Ещё один Load Image и провод к следующему входу референсов
            const id = `${spec.loadNode}_ref${index}`;
            api[id] = structuredClone(load);
            api[id].inputs.image = name;
            api[spec.target.node].inputs[spec.target.input(index)] = [id, 0];
        });
    }
    return api;
}
