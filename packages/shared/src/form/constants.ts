import { ImageValidationConfig, VideoValidationConfig } from "./types";

export const PASSWORD_MIN_LENGTH = 5;
export const PASSWORD_MAX_LENGTH = 30;
export const EMAIL_MAX_LENGTH = 50;
export const CHANGE_PASSWORD_OTP_LENGTH = 5;
export const BLOG_BODY_MIN_LENGTH = 500;
export const BLOG_BODY_MAX_LENGTH = 10000;
export const BLOG_TITLE_MIN_LENGTH = 5;
export const BLOG_TITLE_MAX_LENGTH = 75;
export const BLOG_SUBTITLE_MIN_LENGTH = 5;
export const BLOG_SUBTITLE_MAX_LENGTH = 75;
export const INVITATION_NOTE_MAX_LENGTH = 100;
export const PERSONA_NAME_MAX_LENGTH = 50;
export const PERSONA_NOTE_MAX_LENGTH = 500;
export const DATASET_CAPTION_MAX_LENGTH = 2000;
/** Паспорт внешности: только взрослые персонажи */
export const APPEARANCE_AGE_MIN = 18;
export const APPEARANCE_AGE_MAX = 80;
export const APPEARANCE_TEXT_MAX = 300;
/** Фото за один запрос загрузки */
export const DATASET_UPLOAD_MAX_FILES = 20;
/** Обучение LoRA: меньше фото — персона не выучится (обычно 20–40) */
export const LORA_MIN_IMAGES = 5;
/** Проверочных промптов для тестовых фото (каждый — минуты на Mac на каждый шаг) */
export const LORA_SAMPLE_PROMPTS_MAX = 4;
/** Фото в одном наборе (для LoRA обычно 25–40) */
export const DATASET_MAX_IMAGES = 200;
/** Минимум по короткой стороне — меньше для обучения бесполезно */
export const DATASET_IMAGE_MIN_SIDE = 512;
/** Размер копии для обучения (по длинной стороне, без увеличения) */
export const DATASET_TRAIN_SIZE = 1024;
/** «Сгенерировать» в набор: сколько фото за раз (длина промпта не ограничена) */
export const GENERATE_MAX_COUNT = 16;
export const GENERATE_COUNT_PRESETS = [1, 2, 4, 8] as const;
/** Размеры генерации (Z-Image и похожие обучены на ~1 Мп) */
export const GENERATE_SIZES = {
    portrait: { width: 832, height: 1216 },
    square: { width: 1024, height: 1024 },
    landscape: { width: 1216, height: 832 },
} as const;
export type GenerateSize = keyof typeof GENERATE_SIZES;
export const GENERATE_SIZE_KEYS = Object.keys(GENERATE_SIZES) as [
    GenerateSize,
    ...GenerateSize[],
];
/** Для персоны чаще удобнее портрет */
export const GENERATE_DEFAULT_SIZE: GenerateSize = "portrait";
/**
 * «Описать фото» (Florence-2 PromptGen): caption — подпись для обучения LoRA,
 * prompt — промпт для «Сгенерировать по описанию»
 */
export const DESCRIBE_MODES = ["caption", "prompt"] as const;
/** «Дополнить»: сколько фото-референсов за раз (модели правки принимают больше, но память Mac — нет) */
export const AUGMENT_MAX_REFERENCES = 4;
export type DescribeMode = (typeof DESCRIBE_MODES)[number];
export const ALLOWED_IMAGE_MIME_TYPES = [
    // Основные
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/svg+xml",

    "application/xml", // SVG на Windows
    "text/xml", // SVG в некоторых браузерах

    // Иконки / favicon
    "image/x-icon", // .ico — нестандартный, но широко используется
    "image/vnd.microsoft.icon", // .ico — официальный MIME

    // Современные форматы
    "image/avif",
    "image/jxl", // JPEG XL
    "image/heic",
    "image/heif", // file-type возвращает именно это для HEIC

    // Расширенная совместимость
    "image/tiff",
    "image/bmp",
    "image/jp2",
];
export const AVATAR_CONFIG: ImageValidationConfig = {
    maxFileSizeBytes: 50 * 1024 * 1024, // 50MB
    allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
};
export const BLOG_IMAGE_CONFIG: ImageValidationConfig = {
    maxFileSizeBytes: 50 * 1024 * 1024, // 50MB
    allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
};
/** Фото датасета — только растровые форматы, которые sharp перекодирует для обучения */
export const DATASET_IMAGE_CONFIG: ImageValidationConfig = {
    maxFileSizeBytes: 50 * 1024 * 1024, // 50MB
    allowedMimeTypes: [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/avif",
        "image/tiff",
    ],
};

export const ALLOWED_VIDEO_MIME_TYPES = [
    // Основные
    "video/mp4",
    "video/webm",
    "video/ogg",

    // Apple
    "video/quicktime", // .mov

    // Современные контейнеры
    "video/x-matroska", // .mkv
    "video/x-m4v", // .m4v

    // Legacy (если нужна обратная совместимость)
    "video/x-msvideo", // .avi
    "video/x-ms-wmv", // .wmv
    "video/x-flv", // .flv
    "video/mpeg", // .mpeg
    "video/3gpp", // .3gp (мобильные)
    "video/3gpp2", // .3g2
];
export const BLOG_VIDEO_CONFIG: VideoValidationConfig = {
    maxFileSizeBytes: 500 * 1024 * 1024, // 500MB
    allowedMimeTypes: ALLOWED_VIDEO_MIME_TYPES,
};
/** Загруженные LoRA (страница модели): длины полей и сила */
export const MODEL_LORA_NAME_MAX = 100;
export const MODEL_LORA_FILE_MAX = 300;
export const MODEL_LORA_NOTE_MAX = 1000;
export const MODEL_LORA_TRIGGER_MAX = 100;
export const MODEL_LORA_TRIGGER_NOTE_MAX = 300;
export const MODEL_LORA_TRIGGERS_MAX = 30;
export const MODEL_LORA_URL_MAX = 500;
export const LORA_STRENGTH_MIN = 0;
export const LORA_STRENGTH_MAX = 2;
export const LORA_STRENGTH_DEFAULT = 1;
/** Сколько LoRA можно выбрать в одной генерации */
export const GENERATE_MAX_LORAS = 6;
