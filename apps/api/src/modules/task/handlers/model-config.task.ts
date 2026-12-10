import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import {
    resolveConfig,
    weightsFor,
} from "@/modules/ai-models/registry/workflow";
import { TaskError } from "@/modules/task/task.types";
import { AiModelConfig, settingUsesFiles } from "@myorg/shared/dto";

/** Что нужно обработчикам для проверки настроек модели */
export interface ModelConfigDeps {
    aiModels: AiModelsService;
    aiParams: AiModelParamsService;
}

/**
 * Перед созданием задачи («не плодить»): снимок настроек всё ещё разрешён (у «Повторить» /
 * «Доделать»: закрыли и значение другое / вне границ — отказ со списком изменений) и версия
 * весов скачана в ComfyUI. Модели нет — проверит run (modelUnavailable).
 */
export async function assertModelConfig(
    deps: ModelConfigDeps,
    modelId: string,
    snapshot?: AiModelConfig,
): Promise<void> {
    const model = getModel(modelId);
    if (!model) return;
    if (snapshot) {
        const changes = await deps.aiParams.diff(modelId, snapshot);
        if (changes.length > 0) {
            throw new TaskError("tasks.error.settingsChanged", {
                details: {
                    changes: deps.aiParams.formatChanges(modelId, changes),
                    modelId,
                },
            });
        }
    }
    const config = await modelConfig(deps, model, snapshot);
    const weights = weightsFor(model, config);
    if ((await deps.aiModels.weightsDownloaded(weights)) === false) {
        throw new TaskError("tasks.error.weightsMissing", {
            details: { weights: weights.label, modelId },
        });
    }
    // Включённые настройки, которым нужны файлы (расширитель промпта…)
    for (const def of model.settings ?? []) {
        if (!settingUsesFiles(config[def.key]) || !def.requiresFiles?.length)
            continue;
        if (
            (await deps.aiModels.filesDownloaded(def.requiresFiles)) === false
        ) {
            throw new TaskError("tasks.error.filesMissing", {
                details: {
                    setting: deps.aiParams.settingLabel(def.key),
                    modelId,
                },
            });
        }
    }
}

/**
 * Значения для запуска: снимок задачи (проверенный — неподходящее заменит реестр);
 * у старых задач без снимка — текущие «по умолчанию»
 */
export async function modelConfig(
    deps: ModelConfigDeps,
    model: ModelDefinition,
    snapshot?: AiModelConfig,
): Promise<AiModelConfig> {
    return resolveConfig(
        model,
        snapshot ?? (await deps.aiParams.defaults(model.id)),
    );
}
