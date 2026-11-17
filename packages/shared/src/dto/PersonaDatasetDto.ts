import { ImageDto } from "./ImageDto";

export type DatasetImageSource = "UPLOAD" | "GENERATED" | "AUGMENTED";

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
}

/** Подпись сделана автоматически («Описать фото» с сохранением); ручная правка это снимает */
export interface DatasetImageCaptionMetaDto {
    modelId: string;
    mode: "caption" | "prompt";
    taskId: string;
    /** ISO-дата */
    at: string;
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

/** REGULAR — обычный набор; RESERVE — «Запас» персоны (не для обучения) */
export type DatasetKind = "REGULAR" | "RESERVE";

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
