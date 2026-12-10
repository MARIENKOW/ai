import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";
import {
    AiCapability,
    AiModelConfig,
    AiModelSettingKey,
    AiModelSettingValue,
    AI_TRAINING_SETTING_KEYS,
    isTrainingSettingKey,
    settingUsesFiles,
} from "@myorg/shared/dto";
import {
    ModelDefinition,
    ModelSettingDef,
    ModelWorkflow,
    WeightsVariant,
    WorkflowParam,
} from "@/modules/ai-models/registry/types";

export type WorkflowValues = Partial<Record<WorkflowParam, string | number>>;

/** Настройка с полным описанием — включая версию весов (select из id версий) */
export type FullSettingDef = Omit<ModelSettingDef, "key"> & {
    key: AiModelSettingKey;
};

// ── Действия и воркфлоу ──────────────────────────────────────────────────────

/** Каким воркфлоу модель выполняет действие (нет — для этого действия не подключена) */
export function workflowFor(
    model: ModelDefinition,
    capability: AiCapability,
): ModelWorkflow | undefined {
    if (!model.capabilities.includes(capability)) return undefined;
    return model.workflows?.[capability];
}

/**
 * Типы нод, которые воркфлоу действия может отправить в ComfyUI: сам граф, расширитель
 * промпта, LoRA. Для проверки «всё ли установлено» перед запуском
 */
export function workflowNodeTypes(wf: ModelWorkflow): string[] {
    const types = new Set<string>();
    for (const node of Object.values(wf.api)) types.add(node.class_type);
    for (const node of Object.values(wf.upsampler?.nodes ?? {})) {
        types.add(node.class_type);
    }
    if (wf.loraAfter) types.add("LoraLoaderModelOnly");
    return [...types];
}

/** Подключено ли обучение LoRA: есть рецепт программы обучения */
export function trainingConnected(model: ModelDefinition): boolean {
    return (
        model.capabilities.includes("LORA_TRAINING") &&
        !!model.training?.aiToolkit
    );
}

/** Действия модели, которые можно запускать: есть воркфлоу ComfyUI (обучение — рецепт) */
export function connectedCapabilities(model: ModelDefinition): AiCapability[] {
    return model.capabilities.filter((c) =>
        c === "LORA_TRAINING"
            ? trainingConnected(model)
            : !!workflowFor(model, c),
    );
}

// ── Настройки ────────────────────────────────────────────────────────────────

/**
 * Все настройки модели: сначала версия весов (если версий больше одной), потом настройки
 * из реестра. У неподключённой модели они тоже есть — значения можно выставить заранее
 */
export function settingDefs(
    model: ModelDefinition,
    /**
     * Версия весов: её стандартные значения и границы; нет — версия по умолчанию;
     * null — общие настройки модели без своих значений версий (сайт сам накладывает версию)
     */
    weightsId?: string | null,
): FullSettingDef[] {
    const defs: FullSettingDef[] = [];
    // Версию весов можно выбрать заранее — и у ещё не подключённой модели
    if (model.weights.length > 1) {
        defs.push({
            key: "weights",
            kind: "select",
            default: model.weights[0].id,
            options: model.weights.map((w) => w.id),
            lockedByDefault: true,
        });
    }
    const version =
        weightsId === null
            ? undefined
            : (model.weights.find((w) => w.id === weightsId) ??
              model.weights[0]);
    // Без версии (общие настройки или версий ещё нет) — как в описании модели
    if (!version) return [...defs, ...(model.settings ?? [])];
    return [...defs, ...versionSettingDefs(model, version)];
}

/** Настройки модели у этой версии весов: без выключенных, со своими значениями и границами */
export function versionSettingDefs(
    model: ModelDefinition,
    version: WeightsVariant,
): FullSettingDef[] {
    return (model.settings ?? []).flatMap((def) => {
        const own = version.settings?.[def.key];
        if (own?.enabled === false) return [];
        if (!own) return [def];
        return [
            {
                ...def,
                ...(own.default !== undefined && { default: own.default }),
                ...(own.min !== undefined && { min: own.min }),
                ...(own.max !== undefined && { max: own.max }),
            },
        ];
    });
}

/** id версии весов из набора значений (или версии по умолчанию) */
export function weightsIdOf(
    model: ModelDefinition,
    config: AiModelConfig = {},
): string {
    return weightsFor(model, config).id;
}

/**
 * В каких действиях работает настройка: настройки обучения (train*) — только в обучении;
 * версия весов — во всех воркфлоу ComfyUI (обучение берёт свои веса); остальные — где привязаны
 */
export function settingAppliesTo(
    model: ModelDefinition,
    key: AiModelSettingKey,
): AiCapability[] {
    return connectedCapabilities(model).filter((c) => {
        if (c === "LORA_TRAINING") return isTrainingSettingKey(key);
        const wf = workflowFor(model, c);
        return (
            key === "weights" ||
            !!wf?.settings?.[key as never] ||
            wf?.upsampler?.setting === key ||
            !!wf?.toggleLoras?.some((l) => l.setting === key)
        );
    });
}

/**
 * Снимок для задачи — только настройки, которые работают в этом действии
 * (генерация не тащит настройки обучения и наоборот: иначе «Повторить» отказывал бы
 * из-за чужих настроек)
 */
export function configForCapability(
    model: ModelDefinition,
    config: AiModelConfig,
    capability: AiCapability,
): AiModelConfig {
    return Object.fromEntries(
        Object.entries(config).filter(([key]) =>
            settingAppliesTo(model, key as AiModelSettingKey).includes(
                capability,
            ),
        ),
    ) as AiModelConfig;
}

/** Подходит ли значение под настройку: тип, границы, шаг-целое, список вариантов */
export function isValidSettingValue(
    def: FullSettingDef,
    value: unknown,
): value is AiModelSettingValue {
    switch (def.kind) {
        case "boolean":
            return typeof value === "boolean";
        case "select":
            return (
                typeof value === "string" && (def.options ?? []).includes(value)
            );
        case "int":
        case "float":
            return (
                typeof value === "number" &&
                Number.isFinite(value) &&
                (def.kind === "float" || Number.isInteger(value)) &&
                (def.min === undefined || value >= def.min) &&
                (def.max === undefined || value <= def.max)
            );
    }
}

/**
 * Полный набор значений для запуска: значения из реестра, поверх — переданные
 * (неизвестные ключи и неподходящие значения отбрасываются)
 */
export function resolveConfig(
    model: ModelDefinition,
    overrides: AiModelConfig = {},
): AiModelConfig {
    const config: AiModelConfig = {};
    // Стандартные значения и границы — у выбранной версии весов
    for (const def of settingDefs(model, weightsIdOf(model, overrides))) {
        const value = overrides[def.key];
        config[def.key] = isValidSettingValue(def, value) ? value : def.default;
    }
    return config;
}

/**
 * Значения, с которыми воркфлоу реально запустится: включённые встроенные LoRA подменяют
 * свои настройки (быстрый режим — 8 шагов и cfg 1)
 */
export function effectiveConfig(
    wf: ModelWorkflow,
    resolved: AiModelConfig,
): AiModelConfig {
    const config = { ...resolved };
    for (const lora of wf.toggleLoras ?? []) {
        if (settingUsesFiles(resolved[lora.setting])) {
            Object.assign(config, lora.settings);
        }
    }
    return config;
}

/**
 * Включённые настройками встроенные LoRA: переключатель — с его силой strength,
 * сила LoRA — со значением настройки (0 — выключена)
 */
export function enabledLoras(
    wf: ModelWorkflow,
    resolved: AiModelConfig,
): { name: string; strength: number }[] {
    const loras: { name: string; strength: number }[] = [];
    for (const lora of wf.toggleLoras ?? []) {
        const value = resolved[lora.setting];
        if (value === true && lora.strength !== undefined) {
            loras.push({ name: lora.name, strength: lora.strength });
        } else if (typeof value === "number" && value > 0) {
            loras.push({ name: lora.name, strength: value });
        }
    }
    return loras;
}

/**
 * Цепочка LoRA (LoraLoaderModelOnly) после ноды after: все, кто брал модель из after,
 * берут её из последней LoRA. Ноды — lora_0, lora_1…
 */
export function insertLoras(
    api: ComfyWorkflow,
    after: string,
    loras: { name: string; strength: number }[],
): void {
    if (loras.length === 0) return;
    const consumers: [string, string][] = [];
    for (const [id, node] of Object.entries(api)) {
        for (const [input, value] of Object.entries(node.inputs)) {
            if (Array.isArray(value) && value[0] === after && value[1] === 0) {
                consumers.push([id, input]);
            }
        }
    }
    let source = after;
    loras.forEach((lora, index) => {
        const id = `lora_${index}`;
        if (api[id]) throw new Error(`Нода ${id} уже есть в воркфлоу`);
        api[id] = {
            class_type: "LoraLoaderModelOnly",
            inputs: {
                model: [source, 0],
                lora_name: lora.name,
                strength_model: lora.strength,
            },
        };
        source = id;
    });
    for (const [id, input] of consumers) api[id].inputs[input] = [source, 0];
}

/** Версия весов из набора значений (или основная). Версий нет — ошибка (запускать нечем) */
export function weightsFor(
    model: ModelDefinition,
    config: AiModelConfig = {},
): WeightsVariant {
    const version =
        model.weights.find((w) => w.id === config.weights) ?? model.weights[0];
    if (!version) {
        throw new Error(`У модели ${model.id} нет версий весов`);
    }
    return version;
}

// ── Проверка реестра при старте ──────────────────────────────────────────────

/**
 * Проверка привязок при старте: ноды и входы существуют, значения по умолчанию
 * в границах, версии весов подменяют существующие ноды. Ошибка в реестре должна
 * ронять запуск, а не всплывать посреди генерации.
 */
export function assertWorkflowBindings(model: ModelDefinition): void {
    const fail = (message: string): never => {
        throw new Error(`Реестр моделей: ${model.id} — ${message}`);
    };

    const ids = model.weights.map((w) => w.id);
    if (new Set(ids).size !== ids.length) fail("повторяется id версии весов");
    // Со слотами версии — в базе; без слотов — хотя бы одна в коде
    if (model.slots && ids.length)
        fail("версии весов со слотами — только в базе");
    if (!model.slots && !ids.length) fail("нет версий весов");

    const defs = settingDefs(model);
    const keys = defs.map((d) => d.key);
    // Свои значения версий: известные настройки, значение в своих границах
    for (const version of model.weights) {
        for (const key of Object.keys(version.settings ?? {})) {
            if (!model.settings?.some((d) => d.key === key)) {
                fail(`версия ${version.id}: неописанная настройка ${key}`);
            }
        }
        for (const def of versionSettingDefs(model, version)) {
            if (!isValidSettingValue(def, def.default)) {
                fail(
                    `версия ${version.id}: значение по умолчанию ${def.key} вне границ`,
                );
            }
        }
    }
    if (new Set(keys).size !== keys.length) fail("повторяется настройка");
    for (const def of defs) {
        if (!isValidSettingValue(def, def.default)) {
            fail(`значение по умолчанию настройки ${def.key} вне границ`);
        }
    }

    for (const [capability, wf] of Object.entries(model.workflows ?? {})) {
        const where = `воркфлоу ${capability}`;
        if (!model.capabilities.includes(capability as AiCapability)) {
            fail(`${where}: у модели нет такого умения`);
        }
        if (capability === "IMAGE_EDIT" && !wf.references) {
            fail(`${where}: нет references`);
        }
        if (capability === "CAPTION" && !wf.describeTasks) {
            fail(`${where}: нет describeTasks`);
        }
        if (capability !== "IMAGE_EDIT" && wf.references) {
            fail(`${where}: references только у правки по фото`);
        }
        if (wf.supportsNegative && !wf.inputs.negativePrompt) {
            fail(`${where}: supportsNegative без привязки negativePrompt`);
        }
        assertBindings(`${model.id} (${where})`, wf);
        if (wf.upsampler) {
            const up = wf.upsampler;
            if (!keys.includes(up.setting)) {
                fail(
                    `${where}: расширитель на неописанной настройке ${up.setting}`,
                );
            }
            if (!up.nodes[up.generator]) fail(`${where}: нет ноды generator`);
            if (up.entry && !up.nodes[up.entry.node]) {
                fail(`${where}: нет ноды entry расширителя`);
            }
            if (up.output && !up.nodes[up.output]) {
                fail(`${where}: нет ноды output расширителя`);
            }
            if (!wf.inputs.prompt) fail(`${where}: расширитель без prompt`);
            for (const id of Object.keys(up.nodes)) {
                if (wf.api[id])
                    fail(`${where}: нода расширителя ${id} уже есть`);
            }
            if (up.images && (!wf.references || !up.nodes[up.images.node])) {
                fail(`${where}: images расширителя без references / ноды`);
            }
        }
        for (const key of Object.keys(wf.settings ?? {})) {
            if (!keys.includes(key as AiModelSettingKey)) {
                fail(`${where}: привязана неописанная настройка ${key}`);
            }
        }
        if (wf.loraAfter && !wf.api[wf.loraAfter]) {
            fail(`${where}: точка вставки LoRA ${wf.loraAfter} — нет ноды`);
        }
        for (const lora of wf.toggleLoras ?? []) {
            const def = defs.find((d) => d.key === lora.setting);
            if (!wf.loraAfter) fail(`${where}: toggleLoras без loraAfter`);
            if (def?.kind === "boolean") {
                if (lora.strength === undefined) {
                    fail(
                        `${where}: LoRA ${lora.name} — переключателю нужна strength`,
                    );
                }
            } else if (def?.kind === "float") {
                if (lora.strength !== undefined) {
                    fail(
                        `${where}: LoRA ${lora.name} — сила из настройки, strength не нужна`,
                    );
                }
                if (def.min !== 0) {
                    fail(
                        `${where}: LoRA ${lora.name} — у силы min должен быть 0 (выключена)`,
                    );
                }
            } else {
                fail(
                    `${where}: LoRA ${lora.name} — настройка ${lora.setting} не boolean и не float`,
                );
            }
            if (
                !def?.requiresFiles?.some(
                    (f) => f.folder === "loras" && f.name === lora.name,
                )
            ) {
                fail(
                    `${where}: LoRA ${lora.name} нет в requiresFiles настройки`,
                );
            }
            for (const [key, value] of Object.entries(lora.settings ?? {})) {
                const target = defs.find((d) => d.key === key);
                if (!target || !wf.settings?.[key as never]) {
                    fail(
                        `${where}: LoRA ${lora.name} подменяет непривязанную ${key}`,
                    );
                }
                if (!isValidSettingValue(target!, value)) {
                    fail(`${where}: LoRA ${lora.name} — ${key} вне границ`);
                }
            }
        }
        for (const variant of model.weights) {
            for (const nodeId of Object.keys(variant.nodes)) {
                if (!wf.api[nodeId]) {
                    fail(
                        `${where}: версия весов ${variant.id} подменяет ноду ${nodeId}, её нет`,
                    );
                }
            }
        }
    }
    if (model.workflows) {
        for (const variant of model.weights) {
            if (Object.keys(variant.nodes).length === 0) {
                fail(`версия весов ${variant.id} без нод-загрузчиков`);
            }
        }
    }

    // Обучение: рецепт только при умении LORA_TRAINING и со всеми настройками обучения
    if (model.training) {
        if (!model.capabilities.includes("LORA_TRAINING")) {
            fail("рецепт обучения без умения LORA_TRAINING");
        }
        for (const key of AI_TRAINING_SETTING_KEYS) {
            if (!keys.includes(key)) fail(`обучение без настройки ${key}`);
        }
    } else if (keys.some((k) => isTrainingSettingKey(k))) {
        fail("настройки обучения без рецепта обучения");
    }
}

function assertBindings(id: string, wf: ModelWorkflow): void {
    if (wf.references) {
        const { loadNode, target } = wf.references;
        if (wf.api[loadNode]?.class_type !== "LoadImage") {
            throw new Error(
                `Реестр моделей: ${id} — references.loadNode ${loadNode} не Load Image`,
            );
        }
        const first = wf.api[target.node]?.inputs[target.input(0)];
        if (!Array.isArray(first) || first[0] !== loadNode) {
            throw new Error(
                `Реестр моделей: ${id} — вход ${target.node}.${target.input(0)} не подключён к ${loadNode}`,
            );
        }
    }
    if (wf.describeTasks && !wf.inputs.task) {
        throw new Error(
            `Реестр моделей: ${id} — есть describeTasks, но параметр task не привязан`,
        );
    }
    const refs = [
        ...Object.entries(wf.inputs),
        ...Object.entries(wf.settings ?? {}),
    ];
    for (const [param, ref] of refs) {
        const node = wf.api[ref.node];
        if (!node) {
            throw new Error(
                `Реестр моделей: ${id} — ${param} ссылается на ноду ${ref.node}, её нет в воркфлоу`,
            );
        }
        if (!(ref.input in node.inputs)) {
            throw new Error(
                `Реестр моделей: ${id} — у ноды ${ref.node} (${node.class_type}) нет входа ${ref.input} для ${param}`,
            );
        }
    }
}

// ── Сборка воркфлоу для запуска ──────────────────────────────────────────────

/** Только параметры, которые воркфлоу действия привязал (у правки по фото нет размера и т.п.) */
export function boundValues(
    model: ModelDefinition,
    capability: AiCapability,
    values: WorkflowValues,
): WorkflowValues {
    const inputs = workflowFor(model, capability)?.inputs ?? {};
    return Object.fromEntries(
        Object.entries(values).filter(([param]) => param in inputs),
    );
}

/**
 * Копия воркфлоу действия: версия весов (загрузчики), настройки (config — уже
 * проверенные значения, см. resolveConfig), наши параметры; неуказанное — как в файле.
 * references — имена фото, загруженных в ComfyUI (/upload/image), для правки по фото.
 */
export function buildWorkflow(
    model: ModelDefinition,
    capability: AiCapability,
    values: WorkflowValues,
    references: string[] = [],
    config: AiModelConfig = {},
    /** Выбранные в генерации LoRA (загруженные и обученные) — после встроенных */
    loras: { name: string; strength: number }[] = [],
): ComfyWorkflow {
    const wf = workflowFor(model, capability);
    if (!wf) {
        throw new Error(
            `Модель ${model.id} не подключена к ComfyUI для ${capability}`,
        );
    }
    const api = structuredClone(wf.api);
    const resolved = resolveConfig(model, config);
    // Включённые встроенные LoRA подменяют свои настройки (быстрый режим — шаги, cfg)
    const effective = effectiveConfig(wf, resolved);

    // Версия весов: класс и файлы загрузчиков; провода (входы-массивы) остаются
    for (const [nodeId, node] of Object.entries(
        weightsFor(model, resolved).nodes,
    )) {
        const links = Object.fromEntries(
            Object.entries(api[nodeId].inputs).filter(([, v]) =>
                Array.isArray(v),
            ),
        );
        // _meta (заголовок из UI) — только если класс не поменялся, чтобы не путал в логах
        const same = api[nodeId].class_type === node.class_type;
        api[nodeId] = {
            ...(same ? api[nodeId] : {}),
            class_type: node.class_type,
            inputs: { ...node.inputs, ...links },
        };
    }

    for (const [key, ref] of Object.entries(wf.settings ?? {})) {
        const value = effective[key as AiModelSettingKey];
        if (value !== undefined) api[ref.node].inputs[ref.input] = value;
    }

    for (const [param, value] of Object.entries(values)) {
        if (value === undefined) continue;
        const ref = wf.inputs[param as WorkflowParam];
        if (!ref) {
            throw new Error(
                `Модель ${model.id}: параметр ${param} не привязан к воркфлоу ${capability}`,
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

    // Расширитель промпта: промпт → generator, его текст → в поле промпта
    const up = wf.upsampler;
    if (up && resolved[up.setting] === true && wf.inputs.prompt) {
        const promptRef = wf.inputs.prompt;
        const entry = up.entry ?? { node: up.generator, input: "prompt" };
        Object.assign(api, structuredClone(up.nodes));
        api[entry.node].inputs[entry.input] =
            api[promptRef.node].inputs[promptRef.input];
        api[promptRef.node].inputs[promptRef.input] = [
            up.output ?? up.generator,
            0,
        ];
        if (up.images && wf.references) {
            const load = wf.references.loadNode;
            const count = Math.max(references.length, 1);
            for (let i = 0; i < count; i++) {
                api[up.images.node].inputs[up.images.input(i)] = [
                    i === 0 ? load : `${load}_ref${i}`,
                    0,
                ];
            }
        }
    }

    // Встроенные LoRA, включённые настройками (быстрый режим…), и выбранные в генерации
    const chain = [...enabledLoras(wf, resolved), ...loras];
    if (chain.length > 0) {
        if (!wf.loraAfter) {
            throw new Error(
                `Модель ${model.id}: LoRA для ${capability} не подключены (нет loraAfter)`,
            );
        }
        insertLoras(api, wf.loraAfter, chain);
    }
    return api;
}

/** Работает ли негатив в этом действии при этих значениях: вход есть и cfg > 1 */
export function negativeWorks(
    model: ModelDefinition,
    capability: AiCapability,
    config: AiModelConfig = {},
): boolean {
    const wf = workflowFor(model, capability);
    if (!wf?.supportsNegative) return false;
    const cfg = effectiveConfig(wf, resolveConfig(model, config)).cfg;
    return typeof cfg === "number" && cfg > 1;
}
