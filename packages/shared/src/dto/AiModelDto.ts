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

/**
 * Настройки модели, которые можно менять (значения по умолчанию — в реестре моделей,
 * затем SUPERADMIN, затем личные значения админа). weights — версия весов (файлы).
 */
export const AI_MODEL_SETTING_KEYS = [
    "weights",
    "steps",
    "cfg",
    "guidance",
    "sampler",
    "scheduler",
    "shift",
    "referenceMegapixels",
    "upsampler",
    // Встроенные LoRA модели (вкл/выкл): быстрый режим и т.п.
    "fastLora",
    // LoRA стиля (сила; 0 — выключена). Новая LoRA — ключ здесь, в AI_LORA_SETTING_KEYS и тексты
    "loraAmateurSnapshot",
    "loraRealisticCandid",
    "loraIvdaria",
    "loraRealisticSnapshotKrea",
    "maxTokens",
    "numBeams",
    "doSample",
    // Обучение LoRA (AI-Toolkit) — работают только в действии LORA_TRAINING
    "trainSteps",
    "trainLearningRate",
    "trainRank",
    "trainAlpha",
    "trainResolution",
    "trainBatch",
    "trainOptimizer",
    "trainFocus",
    "trainCaptionDropout",
    "trainSaveEvery",
    "trainSamples",
    "trainSampleStart",
    "trainQuantize",
    "trainLowVram",
    "trainCacheText",
] as const;
export type AiModelSettingKey = (typeof AI_MODEL_SETTING_KEYS)[number];

/** Настройки обучения LoRA: в генерацию и описание фото не попадают */
export const AI_TRAINING_SETTING_KEYS = [
    "trainSteps",
    "trainLearningRate",
    "trainRank",
    "trainAlpha",
    "trainResolution",
    "trainBatch",
    "trainOptimizer",
    "trainFocus",
    "trainCaptionDropout",
    "trainSaveEvery",
    "trainSamples",
    "trainSampleStart",
    "trainQuantize",
    "trainLowVram",
    "trainCacheText",
] as const satisfies readonly AiModelSettingKey[];
export type AiTrainingSettingKey = (typeof AI_TRAINING_SETTING_KEYS)[number];

/** LoRA стиля: сила 0…2, 0 — выключена. В админке — отдельным разделом */
export const AI_LORA_SETTING_KEYS = [
    "loraAmateurSnapshot",
    "loraRealisticCandid",
    "loraIvdaria",
    "loraRealisticSnapshotKrea",
] as const satisfies readonly AiModelSettingKey[];

export const isLoraSettingKey = (key: string): boolean =>
    (AI_LORA_SETTING_KEYS as readonly string[]).includes(key);

/**
 * Включена ли настройка, которой нужны файлы: переключатель — true,
 * сила LoRA — больше 0. Только включённым проверяем файлы в ComfyUI
 */
export const settingUsesFiles = (value: unknown): boolean =>
    value === true || (typeof value === "number" && value > 0);

export const isTrainingSettingKey = (
    key: string,
): key is AiTrainingSettingKey =>
    (AI_TRAINING_SETTING_KEYS as readonly string[]).includes(key);

/**
 * Оптимизаторы AI-Toolkit: adamw8 — его собственный 8-битный (меньше памяти, работает и на Mac),
 * adamw — обычный, adamw8bit — через bitsandbytes (только NVIDIA), prodigy — сам подбирает шаг обучения
 */
export const AI_TRAINING_OPTIMIZERS = [
    "adamw8",
    "adamw",
    "adamw8bit",
    "prodigy",
] as const;

/** Размер фото при обучении: одно значение или несколько (учится на всех) */
export const AI_TRAINING_RESOLUTIONS = [
    "512",
    "768",
    "1024",
    "512,768,1024",
] as const;

/** На что упор (AI-Toolkit content_or_style): содержание / баланс / стиль */
export const AI_TRAINING_FOCUS = ["content", "balanced", "style"] as const;
export type AiModelSettingValue = string | number | boolean;
export type AiModelSettingKind = "int" | "float" | "select" | "boolean";
export type AiModelConfig = Partial<
    Record<AiModelSettingKey, AiModelSettingValue>
>;

/** Сэмплеры ComfyUI (comfy/samplers.py, SAMPLER_NAMES) */
export const COMFY_SAMPLERS = [
    "euler",
    "euler_cfg_pp",
    "euler_ancestral",
    "euler_ancestral_cfg_pp",
    "heun",
    "heunpp2",
    "exp_heun_2_x0",
    "exp_heun_2_x0_sde",
    "dpm_2",
    "dpm_2_ancestral",
    "lms",
    "dpm_fast",
    "dpm_adaptive",
    "dpmpp_2s_ancestral",
    "dpmpp_2s_ancestral_cfg_pp",
    "dpmpp_sde",
    "dpmpp_sde_gpu",
    "dpmpp_2m",
    "dpmpp_2m_cfg_pp",
    "dpmpp_2m_sde",
    "dpmpp_2m_sde_gpu",
    "dpmpp_2m_sde_heun",
    "dpmpp_2m_sde_heun_gpu",
    "dpmpp_3m_sde",
    "dpmpp_3m_sde_gpu",
    "ddpm",
    "lcm",
    "ipndm",
    "ipndm_v",
    "deis",
    "cfgpp_ud10_ab",
    "res_multistep",
    "res_multistep_cfg_pp",
    "res_multistep_ancestral",
    "res_multistep_ancestral_cfg_pp",
    "gradient_estimation",
    "gradient_estimation_cfg_pp",
    "er_sde",
    "seeds_2",
    "seeds_3",
    "sa_solver",
    "sa_solver_pece",
    "ddim",
    "uni_pc",
    "uni_pc_bh2",
] as const;

/** Расписания шума ComfyUI (comfy/samplers.py, SCHEDULER_NAMES) */
export const COMFY_SCHEDULERS = [
    "simple",
    "sgm_uniform",
    "karras",
    "exponential",
    "ddim_uniform",
    "beta",
    "normal",
    "linear_quadratic",
    "kl_optimal",
] as const;

/** Настройка модели: тип, границы, значение из реестра, к каким действиям относится */
export interface AiModelSettingDto {
    key: AiModelSettingKey;
    kind: AiModelSettingKind;
    /** Значение из реестра (то, что выставлено в коде) */
    default: AiModelSettingValue;
    min: number | null;
    max: number | null;
    step: number | null;
    /** Варианты для select (у weights — id версий весов) */
    options: string[] | null;
    /** По умолчанию админам менять нельзя (версия весов) */
    lockedByDefault: boolean;
    /** В каких действиях настройка работает (у всех — значит во всех воркфлоу модели) */
    appliesTo: AiCapability[];
    /**
     * Для включения нужны файлы (расширитель промпта…): скачаны — true, нет — false
     * (включить нельзя); null — файлов не нужно или ComfyUI не спрашивали
     */
    filesReady: boolean | null;
}

/** Версия весов модели: какие файлы грузит ComfyUI */
/** Слот-загрузчик шаблона модели: файл какой папки ComfyUI выбирается у версии весов */
export const AI_LOADER_SLOTS = ["model", "clip", "vae"] as const;
export type AiLoaderSlot = (typeof AI_LOADER_SLOTS)[number];

export interface AiModelSlotDto {
    name: AiLoaderSlot;
    folder: "diffusion_models" | "text_encoders" | "vae";
    /** Обязателен у новой версии (иначе — как у версии по умолчанию) */
    required: boolean;
}

/** Своя настройка версии весов: есть ли, стандартное значение, границы */
export interface AiVersionSettingDto {
    enabled?: boolean;
    default?: AiModelSettingValue;
    min?: number;
    max?: number;
}

export interface AiModelWeightsDto {
    id: string;
    label: string;
    /** Короткое описание (ⓘ рядом с выбором версии); null — нет */
    description: string | null;
    /** Добавлена на сайте (можно изменить / удалить): id записи; из реестра — null */
    customId: string | null;
    /** Свои стандартные значения и границы настроек этой версии */
    settings: Partial<Record<AiModelSettingKey, AiVersionSettingDto>>;
    /** Файлы по слотам-загрузчикам (для «Взять настройки из…» и правки) */
    slotFiles: Partial<Record<AiLoaderSlot, string>>;
    /** Ссылка, откуда взята (у добавленных на сайте) */
    sourceUrl: string | null;
    /** Файлы есть в ComfyUI: true/false; null — не проверяли (ComfyUI не отвечает) */
    downloaded: boolean | null;
    /** Модель скачивается сама при первом запуске (файлов проверять не нужно) */
    autoDownload: boolean;
    /** Файлы версии описаны в реестре — можно проверить, скачана ли (у неподключённых — нет) */
    checkable: boolean;
}

export interface AiModelDto {
    id: string;
    name: string;
    description: string;
    strengths: string[];
    capabilities: AiCapability[];
    /** Слоты-загрузчики шаблона: по ним на сайте добавляются версии весов; пусто — нельзя */
    slots: AiModelSlotDto[];
    /**
     * Семейство для LoRA: LoRA подходит всем моделям семейства (Krea 2 Raw и Turbo — «krea2»).
     * Без семейства в реестре — id модели
     */
    loraFamily: string;
    /** Можно ли добавлять LoRA (модель генерирует картинки) */
    lorasSupported: boolean;
    /** Все умения модели — вспомогательные */
    auxiliary: boolean;
    /** Подключена к ComfyUI хотя бы для одного умения (есть воркфлоу) */
    connected: boolean;
    /** Для каких умений есть воркфлоу — только ими можно запускать (остальные — «Не подключена») */
    connectedFor: AiCapability[];
    /** Негативный промпт работает при значениях из реестра (вход есть и cfg > 1) */
    supportsNegative: boolean;
    /** У «Фото по тексту» есть вход негатива — работает, если cfg > 1 (у каждого админа свой cfg) */
    negativeInput: boolean;
    /** Версии весов (первая — основная) */
    weights: AiModelWeightsDto[];
    /** Версия по умолчанию для всех (сохранённая SUPERADMIN, иначе основная); нет версий — null */
    defaultWeights: string | null;
    /** Настройки, которые можно менять (у неподключённых — только версия весов) */
    settings: AiModelSettingDto[];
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

/** Состояние программы обучения LoRA (AI-Toolkit) — для SUPERADMIN */
export interface AiTrainerStatusDto {
    name: "ai-toolkit";
    /** Куда подключается API (AITOOLKIT_URL) */
    url: string;
    online: boolean;
    /** Папка результатов обучения (LoRA, чекпоинты, тестовые фото) — на машине с AI-Toolkit */
    trainingFolder: string | null;
    /** Папка наборов фото для обучения */
    datasetsFolder: string | null;
    /** Обучения в самом AI-Toolkit: идёт / ждёт в очереди */
    jobsRunning: number;
    jobsQueued: number;
    /** Почему не отвечает — сырая ошибка (правило errorData) */
    errorData: Record<string, unknown> | null;
    checkedAt: string;
}

export interface AiModelsOverviewDto {
    models: AiModelDto[];
    /** Модель по умолчанию для каждого умения (только действующие) */
    defaults: Partial<Record<AiCapability, string>>;
}

/** Почему личное значение админа сейчас не используется */
export type AiModelParamIgnored = "locked" | "invalid";

/** Одна настройка модели: все уровни значений и что пойдёт в запуск */
export interface AiModelParamDto {
    key: AiModelSettingKey;
    /** Значение из реестра (к нему сбрасывает SUPERADMIN) */
    registryValue: AiModelSettingValue;
    /** «По умолчанию» — от SUPERADMIN или из реестра */
    defaultValue: AiModelSettingValue;
    /** SUPERADMIN поменял значение по умолчанию */
    defaultCustom: boolean;
    /** Сохранённое значение SUPERADMIN вне границ (после обновления сайта) — используется реестр */
    defaultInvalid: boolean;
    /** Админам менять нельзя */
    locked: boolean;
    /** SUPERADMIN поменял замок (иначе — как в реестре) */
    lockCustom: boolean;
    /** Личное значение (сохранённое), null — нет */
    mineValue: AiModelSettingValue | null;
    /** Личное есть, но не используется: закрыто / вне границ */
    mineIgnored: AiModelParamIgnored | null;
    /** Что пойдёт в запуск у этого админа */
    value: AiModelSettingValue;
}

export interface AiModelParamsDto {
    modelId: string;
    /** Версия значений по умолчанию — для защиты от правки в двух окнах */
    version: number;
    /**
     * Чьи настройки в params: какая версия весов (у каждой свои значения и границы);
     * выбор версии (weights) — общий для модели
     */
    weightsId: string;
    params: AiModelParamDto[];
}
