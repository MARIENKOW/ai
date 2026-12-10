import { AiModelConfig } from "./AiModelDto";
import { ImageDto } from "./ImageDto";

export const LORA_STATUSES = [
    "TRAINING",
    "READY",
    "FAILED",
    "CANCELLED",
] as const;
export type LoraStatus = (typeof LORA_STATUSES)[number];

/** Тестовое фото на шаге step по проверочному промпту */
export interface LoraSampleDto {
    step: number;
    /** Номер промпта в samplePrompts LoRA */
    promptIndex: number;
    image: ImageDto;
}

/** Промежуточная LoRA на шаге step (последний — итоговая) */
export interface LoraCheckpointDto {
    step: number;
    /** Имя для ComfyUI (lora_name) */
    file: string;
    /** Размер файла, байты */
    size: number | null;
}

/**
 * Что с обучением прямо сейчас — по самому AI-Toolkit (у «учащейся» LoRA):
 * queued — ждёт его очереди, running — учится, stopping — останавливается,
 * offline — AI-Toolkit не отвечает (статус неизвестен)
 */
export interface LoraTrainerStateDto {
    state: "queued" | "running" | "stopping" | "offline";
    step: number;
    totalSteps: number;
    /** Этап («Loading transformer»…) */
    info: string | null;
    /** Скорость («3.1s/it») */
    speed: string | null;
}

/** Фото набора в снимке обучения */
export interface LoraImageDto {
    imageId: string;
    caption: string;
}

/** Базовая модель LoRA (из реестра) */
export interface LoraBaseModelDto {
    id: string;
    /** Название из реестра; если модель убрали из реестра — её id */
    name: string;
    /** false — выключена в реестре, не запускается на этом железе или удалена из реестра */
    available: boolean;
}

/**
 * LoRA персоны — одно обучение (версий нет). Создание сразу запускает обучение;
 * видна только владельцу персоны (SUPERADMIN — все)
 */
export interface LoraDto {
    id: string;
    personaId: string;
    name: string;
    note: string | null;
    status: LoraStatus;
    /** С какой базовой моделью обучена — работает только с ней */
    baseModel: LoraBaseModelDto;
    triggerWord: string;
    trainer: string;
    /** Набор, на котором учили; null — его удалили (снимок — images) */
    dataset: { id: string; name: string } | null;
    datasetName: string;
    imageCount: number;
    images: LoraImageDto[];
    /** Снимок настроек обучения (train*) */
    config: AiModelConfig;
    samplePrompts: string[];
    /** Задача обучения (прогресс, ошибка, «Продолжить» — у неё) */
    taskId: string | null;
    totalSteps: number;
    /** Последний шаг, до которого дошло обучение */
    lastStep: number;
    /** Почему упала / остановлена — ключ перевода; null — нет */
    error: string | null;
    /** Сырая ошибка: сообщение AI-Toolkit (info), хвост его лога (log) */
    errorData: Record<string, unknown> | null;
    /** Состояние у AI-Toolkit (только у «учащейся»); null — следит наша задача или не спрашивали */
    live: LoraTrainerStateDto | null;
    /** Выбранный чекпоинт — «наша LoRA»; null — последний */
    selectedStep: number | null;
    /** Сила по умолчанию (0…2) — с ней LoRA добавляется в генерацию */
    strength: number;
    checkpoints: LoraCheckpointDto[];
    /** Сетка «шаг × промпт» */
    samples: LoraSampleDto[];
    createdAt: string;
    finishedAt: string | null;
    updatedAt: string;
}
