/** Основные умения — то, ради чего модель выбирают в интерфейсе */
export const AI_PRIMARY_CAPABILITIES = [
    "TEXT_TO_IMAGE",
    "IMAGE_EDIT",
    "LORA_TRAINING",
    "IMAGE_TO_VIDEO",
] as const;

/** Вспомогательные умения — шаги конвейера, которые можно включать/отключать */
export const AI_AUXILIARY_CAPABILITIES = [
    "CAPTION",
    "UPSCALE",
    "DETAIL",
    "SEGMENT",
    "POSE",
    "BG_REMOVE",
    "FACE",
    "TTS",
    "LIPSYNC",
    "PROMPT_HELPER",
] as const;

export const AI_CAPABILITIES = [
    ...AI_PRIMARY_CAPABILITIES,
    ...AI_AUXILIARY_CAPABILITIES,
] as const;

export type AiCapability = (typeof AI_CAPABILITIES)[number];

export const COMPUTE_PROFILES = ["mac", "nvidia"] as const;
export type ComputeProfile = (typeof COMPUTE_PROFILES)[number];

/**
 * Статус модели на текущем железе:
 * ok — работает; experimental — запускается, но медленно/с ограничениями;
 * unsupported — на этом железе не запустится (включить нельзя).
 */
export type AiModelHardwareStatus = "ok" | "experimental" | "unsupported";

export type AiModelSpeed = "fast" | "medium" | "slow";

export interface AiModelResourcesDto {
    /** ≈ память видеокарты (на Mac — общая память), ГБ */
    vramGb: number | null;
    /** ≈ размер весов на диске, ГБ */
    diskGb: number | null;
    speed: AiModelSpeed | null;
    /** Пояснение к варианту под текущее железо */
    note: string | null;
}

export interface AiModelDto {
    id: string;
    name: string;
    description: string;
    strengths: string[];
    capabilities: AiCapability[];
    /** Все умения модели — вспомогательные */
    auxiliary: boolean;
    license: string | null;
    status: AiModelHardwareStatus;
    resources: AiModelResourcesDto;
    enabled: boolean;
    /** Для каких умений модель выбрана по умолчанию */
    defaultFor: AiCapability[];
}

export interface AiModelsOverviewDto {
    profile: ComputeProfile;
    models: AiModelDto[];
    /** Модель по умолчанию для каждого умения (только действующие) */
    defaults: Partial<Record<AiCapability, string>>;
}
