import { ImageProcessingConfig } from "@/infrastructure/file/img/image.types";
import { ImageFilesValidationOptions } from "@/infrastructure/file/img/pipes/imageFiles.pipe";
import {
    DATASET_IMAGE_CONFIG,
    DATASET_IMAGE_MIN_SIDE,
    DATASET_TRAIN_SIZE,
    DATASET_UPLOAD_MAX_FILES,
} from "@myorg/shared/form";

/** Поле multipart-формы с фото */
export const DATASET_UPLOAD_FIELD = "images";

export const DATASET_UPLOAD_VALIDATION: ImageFilesValidationOptions = {
    field: DATASET_UPLOAD_FIELD,
    config: DATASET_IMAGE_CONFIG,
    maxFiles: DATASET_UPLOAD_MAX_FILES,
    minSide: DATASET_IMAGE_MIN_SIDE,
    messages: {
        tooLarge: "form.file.dataset.tooLarge",
        tooMany: "form.file.dataset.tooMany",
        tooSmall: "form.file.dataset.tooSmall",
    },
};

/** Оригинал храним как есть */
export const DATASET_ORIGINAL_PROCESSING: ImageProcessingConfig = {
    mode: "original",
};

/** Копия для обучения: ≤1024 по длинной стороне, без увеличения, повёрнута по EXIF */
export const DATASET_TRAIN_PROCESSING: ImageProcessingConfig = {
    mode: "webp-resize",
    width: DATASET_TRAIN_SIZE,
    height: DATASET_TRAIN_SIZE,
    fit: "inside",
    withoutEnlargement: true,
    autoOrient: true,
    quality: 95,
};
