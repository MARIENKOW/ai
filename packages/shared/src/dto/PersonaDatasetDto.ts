import { ImageDto } from "./ImageDto";

export type DatasetImageSource = "UPLOAD" | "GENERATED" | "AUGMENTED";

export interface DatasetImageDto {
    id: string;
    /** Оригинал как загрузили */
    original: ImageDto;
    /** Копия ≤1024 px для обучения */
    train: ImageDto | null;
    caption: string;
    source: DatasetImageSource;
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
