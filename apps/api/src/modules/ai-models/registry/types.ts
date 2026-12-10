import { DescribeMode } from "@myorg/shared/form";
import {
    AI_AUXILIARY_CAPABILITIES,
    AiCapability,
    AiModelSettingKey,
    AiModelSettingKind,
    AiModelSettingValue,
} from "@myorg/shared/dto";
import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";

/**
 * Список файлов ComfyUI, где виден файл весов (GET /models/{folder}). .gguf ComfyUI-GGUF
 * показывает отдельно: unet_gguf (из diffusion_models) и clip_gguf (из text_encoders).
 * loras — LoRA, которые воркфлоу грузит сам (правка по фото) или включаются настройкой
 */
export type WeightsFolder =
    | "diffusion_models"
    | "text_encoders"
    | "vae"
    | "loras"
    | "unet_gguf"
    | "clip_gguf";

/** Файл, который должен лежать в ComfyUI */
export interface WeightsFile {
    folder: WeightsFolder;
    name: string;
}

/** Нода-загрузчик в версии весов: какой класс и с какими файлами (провода не трогаем) */
export interface WeightsNode {
    class_type: string;
    inputs: Record<string, string | number | boolean>;
}

/**
 * Версия весов модели (GGUF / INT8 / BF16…): одни и те же воркфлоу, другие файлы.
 * nodes подменяют ноды-загрузчики во ВСЕХ воркфлоу модели (id нод у них общие).
 */
export interface WeightsVariant {
    /** Стабильный id: хранится в БД и в задачах, менять нельзя */
    id: string;
    label: string;
    /** Короткое описание версии (ⓘ рядом с выбором) — по желанию */
    description?: string;
    /**
     * Свои стандартные значения и границы настроек этой версии (Raw: 28 шагов, CFG 4,5;
     * Turbo: 8 шагов, CFG 1). enabled: false — у этой версии настройки нет
     */
    settings?: VersionSettings;
    /** Добавлена на сайте (таблица ai_model_versions): её id записи; из реестра — нет */
    customId?: string;
    /** Ссылка, откуда взята (у добавленных на сайте) */
    sourceUrl?: string;
    /** Какие файлы должны лежать в ComfyUI. Пусто + autoDownload — модель скачивается сама */
    files: readonly WeightsFile[];
    autoDownload?: boolean;
    /** Ноды-загрузчики по id; у неподключённых моделей — пусто (только справка) */
    nodes: Record<string, WeightsNode>;
}

/** Ключи настроек, кроме версии весов (она описывается списком weights) */
export type ModelSettingKey = Exclude<AiModelSettingKey, "weights">;

/** Настройка у конкретной версии весов: есть ли, своё значение по умолчанию, свои границы */
export interface VersionSetting {
    enabled?: boolean;
    default?: AiModelSettingValue;
    min?: number;
    max?: number;
}

export type VersionSettings = Partial<Record<ModelSettingKey, VersionSetting>>;

/**
 * Загрузчик файла в воркфлоу модели (разметка шаблона): нода и как её собрать для файла.
 * Версии весов, добавленные на сайте, задают только файлы по слотам — ноды строит make
 * (по расширению: .gguf — загрузчик ComfyUI-GGUF)
 */
export interface LoaderSlot {
    /** id ноды-загрузчика во всех воркфлоу модели */
    node: string;
    /** Папка ComfyUI, из которой выбирать файл */
    folder: "diffusion_models" | "text_encoders" | "vae";
    /** Нода для файла */
    make: (file: string) => WeightsNode;
    /** Обязателен ли файл у версии (нет — берётся из версии по умолчанию) */
    required?: boolean;
}

export const LOADER_SLOTS = ["model", "clip", "vae"] as const;
export type LoaderSlotName = (typeof LOADER_SLOTS)[number];

/**
 * Настройка модели, которую можно менять. default — «моё» значение (реестр):
 * к нему сбрасывает SUPERADMIN. Куда писать — у каждого воркфлоу в settings.
 */
export interface ModelSettingDef {
    key: ModelSettingKey;
    kind: AiModelSettingKind;
    default: AiModelSettingValue;
    min?: number;
    max?: number;
    step?: number;
    options?: readonly string[];
    /** По умолчанию админам менять нельзя */
    lockedByDefault?: boolean;
    /** Для включения (boolean = true) нужны эти файлы в ComfyUI — без них включить нельзя */
    requiresFiles?: readonly WeightsFile[];
}

/**
 * Встроенная LoRA, которая включается настройкой. Два вида:
 * - переключатель (boolean) с постоянной силой strength — быстрый режим;
 * - сила (float, 0 — выключена) — LoRA стиля, strength не задаётся.
 * Файл — в requiresFiles этой настройки (без файла включить нельзя). Пока включена,
 * settings подменяют значения настроек (8 шагов и cfg 1 у LoRA-ускорителя)
 */
export interface ToggleLora {
    setting: ModelSettingKey;
    /** Имя файла в models/loras ComfyUI */
    name: string;
    /** Только у переключателя: с какой силой включать */
    strength?: number;
    settings?: Partial<Record<ModelSettingKey, AiModelSettingValue>>;
}

/** Параметры генерации, которые платформа подставляет в воркфлоу */
export const WORKFLOW_PARAMS = [
    "prompt",
    "negativePrompt",
    "width",
    "height",
    "seed",
    "batchSize",
    /** Имя картинки, загруженной в ComfyUI (/upload/image) — для описания фото */
    "image",
    /** Режим ноды (у Florence2Run — task: detailed_caption, prompt_gen_…) */
    "task",
] as const;
export type WorkflowParam = (typeof WORKFLOW_PARAMS)[number];

/** Куда в воркфлоу писать параметр: id ноды и имя входа */
export interface WorkflowInputRef {
    node: string;
    input: string;
}

/**
 * Воркфлоу ComfyUI модели: файл в API-формате (экспорт из UI с Dev Mode → Export (API))
 * и привязка наших параметров к его нодам. Значения в файле — по умолчанию.
 */
export interface ModelWorkflow {
    /** Содержимое workflow-api.json */
    api: ComfyWorkflow;
    /**
     * Есть ли у воркфлоу настоящий вход для негативного промпта (negativePrompt в inputs).
     * Работает он только при cfg > 1: при cfg = 1 негатив не считается вовсе — тогда поле
     * в окне генерации не показываем. Обязателен, чтобы это было решено явно.
     */
    supportsNegative: boolean;
    inputs: Partial<Record<WorkflowParam, WorkflowInputRef>>;
    /** Куда писать настройки модели (шаги, CFG…); нет привязки — настройка в этом действии не работает */
    settings?: Partial<Record<ModelSettingKey, WorkflowInputRef>>;
    /**
     * Модели описания фото: значение параметра task для каждого режима
     * («подпись» для обучения / «промпт» для генерации)
     */
    describeTasks?: Record<DescribeMode, string>;
    /**
     * Модели правки по фото («Дополнить»): куда подставлять фото-референсы.
     * Первый — в существующую ноду Load Image (loadNode); остальные — копии этой ноды,
     * подключённые ко входу target.input(i) ноды target.node (i — номер референса с 0).
     */
    references?: {
        loadNode: string;
        target: { node: string; input: (index: number) => string };
        /** Как сослаться на референс в промпте (Klein — <ref_image_0>, Fibo — <image_1>) */
        token: (index: number) => string;
        /** Сколько референсов модель принимает за раз (у нас — до REFERENCE_MAX) */
        max: number;
    };
    /**
     * Куда вставлять цепочку LoRA (LoraLoaderModelOnly): нода, чей выход 0 — MODEL.
     * Все, кто брал модель из неё, берут её из последней LoRA. Нужна для toggleLoras
     * (и LoRA персон — этап 5)
     */
    loraAfter?: string;
    /** LoRA, которые включаются настройками модели (см. ToggleLora) */
    toggleLoras?: readonly ToggleLora[];
    /**
     * Расширитель промпта (включается настройкой setting = true): ноды добавляются в воркфлоу,
     * промпт уходит в generator.prompt, а в inputs.prompt вместо текста — выход generator.
     * images — куда подключить фото-референсы (у правки по фото расширитель их тоже видит)
     */
    upsampler?: {
        setting: ModelSettingKey;
        nodes: ComfyWorkflow;
        generator: string;
        /**
         * Куда класть текст пользователя (нет — generator.prompt). У MiniMax текст сначала
         * вставляется в шаблон (StringReplace), и уже он идёт в generator
         */
        entry?: WorkflowInputRef;
        /** Чей выход 0 идёт в поле промпта (нет — generator; у MiniMax — разбор JSON) */
        output?: string;
        images?: { node: string; input: (index: number) => string };
    };
}

/**
 * Рецепт обучения LoRA в AI-Toolkit: какой код обучения (arch), откуда веса и что
 * подставить в его конфиг. Веса AI-Toolkit берёт сам (Hugging Face или локальный путь) —
 * версии весов ComfyUI тут ни при чём. Конфиг собирает buildAiToolkitConfig (training.ts).
 */
export interface AiToolkitRecipe {
    /** model.arch — какой код обучения (zimage, zimage:turbo, flux2_klein…) */
    arch: string;
    /** model.name_or_path — репозиторий HF или путь на машине с AI-Toolkit */
    nameOrPath: string;
    /** model.extras_name_or_path — откуда энкодер / VAE, если не из nameOrPath */
    extrasNameOrPath?: string;
    /** model.assistant_lora_path — обучающий адаптер (для Turbo-моделей) */
    assistantLoraPath?: string;
    /** Прочие поля model (qtype, model_kwargs…) */
    model?: Record<string, unknown>;
    /** Прочие поля train (noise_scheduler, timestep_type…) */
    train?: Record<string, unknown>;
    /** Тестовые фото по ходу обучения — как генерирует сама модель */
    sample: {
        sampler: string;
        steps: number;
        guidance: number;
        width: number;
        height: number;
    };
    /**
     * Те же файлы, уже лежащие в папке моделей AI-Toolkit (пути от неё). Если на сайте задан
     * AITOOLKIT_MODELS_DIR — обучение берёт их, а не качает nameOrPath / энкодер / VAE с HF
     */
    local?: {
        nameOrPath: string;
        /** model.model_kwargs: путь от папки моделей (text_encoder_path, vae_path…) */
        modelKwargs?: Record<string, string>;
    };
}

/** Чем модель учится (пока одна программа — AI-Toolkit) */
export interface ModelTraining {
    aiToolkit: AiToolkitRecipe;
}

/**
 * Описание модели в реестре. Добавить модель = папка `registry/<id>/model.ts`
 * + строка в `registry/index.ts`. В БД — вкл/выкл, «по умолчанию» и значения настроек.
 */
export interface ModelDefinition {
    /** Стабильный id: хранится в БД, менять нельзя */
    id: string;
    name: string;
    description: string;
    strengths: readonly string[];
    capabilities: readonly AiCapability[];
    /**
     * Семейство для LoRA: одна нейросеть в разных моделях реестра (Krea 2 Raw и Turbo — «krea2»).
     * LoRA, добавленная на странице любой из них, подходит всем. Нет — id модели
     */
    loraFamily?: string;
    /** Лицензия весов — справка для разработчика (на сайте не показывается) */
    license?: string;
    /**
     * Загрузчики файлов (разметка шаблона). Есть — версии весов хранятся в базе
     * (ai_model_versions, правятся на сайте), weights в коде пустой. Нет — версии в коде
     */
    slots?: Partial<Record<LoaderSlotName, LoaderSlot>>;
    /**
     * Версии весов; первая — основная (по умолчанию). У моделей со слотами — пусто в коде,
     * getModel подставляет версии из базы
     */
    weights: readonly WeightsVariant[];
    /** Настройки, которые можно менять (у неподключённых моделей — нет) */
    settings?: readonly ModelSettingDef[];
    /**
     * Воркфлоу ComfyUI на каждое действие: TEXT_TO_IMAGE, IMAGE_EDIT (с references),
     * CAPTION (с describeTasks)… Нет воркфлоу — для этого действия модель не подключена.
     */
    workflows?: Partial<Record<AiCapability, ModelWorkflow>>;
    /**
     * Обучение LoRA (действие LORA_TRAINING). Нет — обучение для модели не подключено.
     * Настройки обучения (train*) — в settings, как и остальные
     */
    training?: ModelTraining;
}

export const defineModel = <T extends ModelDefinition>(model: T): T => model;

const AUXILIARY = new Set<AiCapability>(AI_AUXILIARY_CAPABILITIES);

export const isAuxiliaryModel = (model: ModelDefinition): boolean =>
    model.capabilities.every((c) => AUXILIARY.has(c));

/** Семейство LoRA модели (loraFamily, иначе её id) */
export const loraFamilyOf = (model: ModelDefinition): string =>
    model.loraFamily ?? model.id;

/** К модели можно добавлять LoRA: она генерирует картинки */
export const supportsLoras = (model: ModelDefinition): boolean =>
    model.capabilities.some((c) => c === "TEXT_TO_IMAGE" || c === "IMAGE_EDIT");
