import { AiModelDto, AiModelSettingDto } from "@myorg/shared/dto";

/**
 * Настройки модели у версии весов (то же считает сервер): выключенные у версии убраны,
 * у остальных — свои стандартное значение и границы. Версии нет — версия по умолчанию
 */
export function versionSettings(
    model: AiModelDto,
    weightsId?: string | null,
): AiModelSettingDto[] {
    const version =
        model.weights.find((w) => w.id === weightsId) ?? model.weights[0];
    return model.settings.flatMap((def) => {
        if (def.key === "weights") return [def];
        const own = version?.settings[def.key];
        if (!own) return [def];
        if (own.enabled === false) return [];
        return [
            {
                ...def,
                default: own.default ?? def.default,
                min: own.min ?? def.min,
                max: own.max ?? def.max,
            },
        ];
    });
}
