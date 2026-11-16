import { AiCapability } from "./AiModelDto";

/**
 * Назначение модели персоны. В enum БД есть ещё OTHER — он не используется
 * (оставлен, чтобы не делать миграцию).
 */
export const MODEL_PURPOSES = ["PHOTO", "VIDEO"] as const;
export type ModelPurpose = (typeof MODEL_PURPOSES)[number];

/**
 * Какое умение нужно базовой модели под назначение (кроме обучения LoRA):
 * фото-LoRA учится на фото-модели, видео-LoRA — на видео-модели.
 */
export const PURPOSE_CAPABILITY: Record<ModelPurpose, AiCapability> = {
    PHOTO: "TEXT_TO_IMAGE",
    VIDEO: "IMAGE_TO_VIDEO",
};

/** Умения, которые нужны базовой модели для модели персоны с таким назначением */
export const baseCapabilitiesFor = (purpose: ModelPurpose): AiCapability[] => [
    "LORA_TRAINING",
    PURPOSE_CAPABILITY[purpose],
];

export interface PersonaModelBaseDto {
    id: string;
    /** Название из реестра; если модель убрали из реестра — её id */
    name: string;
    /** false — выключена в реестре, не запускается на этом железе или удалена из реестра */
    available: boolean;
}

export interface PersonaModelDatasetDto {
    id: string;
    name: string;
}

export interface PersonaModelDto {
    id: string;
    personaId: string;
    name: string;
    note: string | null;
    purpose: ModelPurpose;
    /** Триггер-слово LoRA — пишется в подписи фото и в промпты */
    triggerWord: string;
    baseModel: PersonaModelBaseDto;
    dataset: PersonaModelDatasetDto | null;
    createdAt: string;
    updatedAt: string;
}
