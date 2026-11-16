import {
    AI_AUXILIARY_CAPABILITIES,
    AiCapability,
    AiModelHardwareStatus,
    AiModelSpeed,
    ComputeProfile,
} from "@myorg/shared/dto";

/** Вариант модели под конкретное железо (веса/точность/настройки отличаются) */
export interface ModelVariant {
    status: AiModelHardwareStatus;
    /** ≈ ГБ видеопамяти (на Mac — общей памяти) */
    vramGb?: number;
    /** ≈ ГБ весов на диске; точные размеры — таблицей перед загрузкой */
    diskGb?: number;
    speed?: AiModelSpeed;
    note?: string;
}

/**
 * Описание модели в реестре. Добавить модель = папка `registry/<id>/model.ts`
 * + строка в `registry/index.ts`. В БД хранятся только вкл/выкл и «по умолчанию».
 */
export interface ModelDefinition {
    /** Стабильный id: хранится в БД, менять нельзя */
    id: string;
    name: string;
    description: string;
    strengths: readonly string[];
    capabilities: readonly AiCapability[];
    license?: string;
    /** Вариант обязателен для каждого профиля — чтобы явно решать, что делать на Mac */
    variants: Record<ComputeProfile, ModelVariant>;
}

export const defineModel = <T extends ModelDefinition>(model: T): T => model;

const AUXILIARY = new Set<AiCapability>(AI_AUXILIARY_CAPABILITIES);

export const isAuxiliaryModel = (model: ModelDefinition): boolean =>
    model.capabilities.every((c) => AUXILIARY.has(c));
