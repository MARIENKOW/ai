/** Статус задачи в AI-Toolkit */
export type AiToolkitJobStatus =
    | "stopped"
    | "queued"
    | "running"
    | "stopping"
    | "completed"
    | "error"
    | (string & {});

/** Задача AI-Toolkit (таблица Job его встроенной базы) */
export interface AiToolkitJob {
    id: string;
    /** Уникальное имя — по нему папка результатов: {trainingFolder}/{name} */
    name: string;
    gpu_ids: string;
    /** Конфиг обучения — JSON-строка */
    job_config: string;
    status: AiToolkitJobStatus;
    stop: boolean;
    step: number;
    total_steps: number | null;
    /** Последнее сообщение («Loading model», текст ошибки…) */
    info: string;
    /** Скорость, например «2.31s/it» */
    speed_string: string;
    pid: number | null;
    job_type: string;
    /** Своя метка — кладём id нашей задачи */
    job_ref: string | null;
    created_at: string;
    updated_at: string;
}

/** Папки AI-Toolkit (на машине, где он запущен) */
export interface AiToolkitSettings {
    TRAINING_FOLDER: string;
    DATASETS_FOLDER: string;
    MODELS_PATH?: string;
}

/** Файл результата: LoRA / чекпоинт (абсолютный путь на машине с AI-Toolkit) */
export interface AiToolkitFile {
    path: string;
    size: number;
}

/** Файл для загрузки в набор */
export interface AiToolkitUploadFile {
    name: string;
    data: Buffer;
    mimeType?: string;
}

/**
 * Конфиг обучения — тот же YAML, что и в AI-Toolkit, только объектом.
 * Собирает рецепт модели в реестре; здесь — без подробностей.
 */
export type AiToolkitJobConfig = Record<string, unknown>;
