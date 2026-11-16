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
    /** ≈ секунд на одно фото ~1 Мп на этом железе — для оценки времени */
    secondsPerImage: number | null;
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
    /** Подключена к ComfyUI (есть воркфлоу) — ею можно генерировать */
    connected: boolean;
    /** Негативный промпт работает (cfg > 1); у Turbo и подобных — нет */
    supportsNegative: boolean;
    license: string | null;
    status: AiModelHardwareStatus;
    resources: AiModelResourcesDto;
    enabled: boolean;
    /** Для каких умений модель выбрана по умолчанию */
    defaultFor: AiCapability[];
}

/** Состояние движка генерации (ComfyUI) — для SUPERADMIN */
export interface AiEngineStatusDto {
    name: "comfyui";
    /** Куда подключается API (COMFYUI_URL) */
    url: string;
    online: boolean;
    version: string | null;
    /** Устройство: mps (Mac), cuda (NVIDIA), cpu */
    device: string | null;
    /** Видеопамять (на Mac — общая), ГБ */
    vramTotalGb: number | null;
    vramFreeGb: number | null;
    /** Задачи в очереди самого ComfyUI */
    queueRunning: number;
    queuePending: number;
    /** Почему не отвечает — сырая ошибка (правило errorData) */
    errorData: Record<string, unknown> | null;
    checkedAt: string;
}

export interface AiModelsOverviewDto {
    profile: ComputeProfile;
    models: AiModelDto[];
    /** Модель по умолчанию для каждого умения (только действующие) */
    defaults: Partial<Record<AiCapability, string>>;
}
