import { DescribeMode } from "@myorg/shared/form";
import {
    AI_AUXILIARY_CAPABILITIES,
    AiCapability,
    AiModelHardwareStatus,
    AiModelSpeed,
    ComputeProfile,
} from "@myorg/shared/dto";
import { ComfyWorkflow } from "@/infrastructure/comfyui/comfyui.types";

/** Вариант модели под конкретное железо (веса/точность/настройки отличаются) */
export interface ModelVariant {
    status: AiModelHardwareStatus;
    /** ≈ ГБ видеопамяти (на Mac — общей памяти) */
    vramGb?: number;
    /** ≈ ГБ весов на диске; точные размеры — таблицей перед загрузкой */
    diskGb?: number;
    speed?: AiModelSpeed;
    /** ≈ секунд на одно фото ~1 Мп — для оценки времени в окне «Сгенерировать» */
    secondsPerImage?: number;
    note?: string;
}

/** Параметры генерации, которые платформа подставляет в воркфлоу */
export const WORKFLOW_PARAMS = [
    "prompt",
    "negativePrompt",
    "width",
    "height",
    "seed",
    "steps",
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
     * Работает ли негативный промпт. Только у моделей с cfg > 1: при cfg = 1 (Turbo и другие
     * дистиллированные) негатив не считается вовсе — поле в окне генерации не показываем.
     * Обязателен, чтобы у каждой модели это было решено явно.
     */
    supportsNegative: boolean;
    inputs: Partial<Record<WorkflowParam, WorkflowInputRef>>;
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
    /** Как запускать в ComfyUI (нет — модель пока только в каталоге) */
    workflow?: ModelWorkflow;
}

export const defineModel = <T extends ModelDefinition>(model: T): T => model;

const AUXILIARY = new Set<AiCapability>(AI_AUXILIARY_CAPABILITIES);

export const isAuxiliaryModel = (model: ModelDefinition): boolean =>
    model.capabilities.every((c) => AUXILIARY.has(c));
