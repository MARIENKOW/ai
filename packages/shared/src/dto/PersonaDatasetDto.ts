import { AiModelConfig } from "./AiModelDto";
import { ImageDto } from "./ImageDto";

export type DatasetImageSource = "UPLOAD" | "GENERATED" | "AUGMENTED";

/** LoRA, с которой сделано фото: загруженная (MODEL) или обученная персоны (PERSONA) */
export interface GenerationLoraDto {
    kind: "MODEL" | "PERSONA";
    id: string;
    name: string;
    /** Файл в ComfyUI (у обученной — выбранный чекпоинт) */
    file: string;
    strength: number;
}

/** Параметры, с которыми фото сгенерировано */
export interface DatasetImageGenerationDto {
    /** Текст, введённый пользователем */
    prompt: string;
    /** Промпт целиком, как ушёл в модель (с паспортом внешности) */
    fullPrompt: string;
    /** Негативный промпт, если модель его поддерживает и он был задан */
    negativePrompt: string | null;
    modelId: string;
    seed: number;
    width: number;
    height: number;
    steps: number | null;
    taskId: string;
    /** «Дополнить»: по каким фото набора сделано (иначе пусто) */
    referenceIds: string[];
    /** Настройки модели, с которыми сделано (версия весов, шаги, CFG…); у старых фото — пусто */
    config: AiModelConfig;
    /** LoRA, с которыми сделано (пусто — без LoRA) */
    loras: GenerationLoraDto[];
}

/** Подпись сделана автоматически («Описать фото» с сохранением); ручная правка это снимает */
export interface DatasetImageCaptionMetaDto {
    modelId: string;
    mode: "caption" | "prompt";
    taskId: string;
    /** ISO-дата */
    at: string;
    /** Настройки модели, с которыми сделана подпись; у старых — пусто */
    config: AiModelConfig;
}

export interface DatasetImageDto {
    id: string;
    /** Оригинал как загрузили */
    original: ImageDto;
    /** Копия ≤1024 px для обучения */
    train: ImageDto | null;
    caption: string;
    /** Подпись автоматическая (null — ручная или пустая) */
    captionMeta: DatasetImageCaptionMetaDto | null;
    source: DatasetImageSource;
    /** С чем сгенерировано (только source = GENERATED) */
    generation: DatasetImageGenerationDto | null;
    /** Сходство лица с эталоном 0–1 (появится с проверкой лиц) */
    similarity: number | null;
    position: number;
    createdAt: string;
}

/** REGULAR — набор персоны; SHARED — «Общая папка» админа (фото без персоны) */
export type DatasetKind = "REGULAR" | "SHARED";

export interface PersonaDatasetDto {
    id: string;
    personaId: string;
    kind: DatasetKind;
    name: string;
    note: string | null;
    imageCount: number;
    /** Первое фото набора — для карточки */
    cover: ImageDto | null;
    createdAt: string;
    updatedAt: string;
}

export interface PersonaDatasetDetailsDto extends PersonaDatasetDto {
    images: DatasetImageDto[];
}

/** «Общая папка» админа: фото без персоны (буфер между персонами, временные) */
export interface SharedPhotosDto {
    images: DatasetImageDto[];
}
