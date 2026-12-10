/** Триггер-слово LoRA и короткая заметка, что оно значит */
export interface LoraTriggerDto {
    word: string;
    note: string | null;
}

/**
 * Загруженная LoRA (файл лежит в папке LoRA ComfyUI). Добавляет SUPERADMIN для всех,
 * привязана к семейству базовой модели: подходит всем его моделям (Krea 2 Raw и Turbo)
 */
export interface ModelLoraDto {
    id: string;
    family: string;
    /** Имя файла, как его видит ComfyUI (lora_name): «krea2/style.safetensors» */
    file: string;
    name: string;
    note: string | null;
    /** Сила по умолчанию (0…2) — с ней LoRA добавляется в генерацию */
    strength: number;
    /** Может быть пусто — LoRA без триггер-слов */
    triggers: LoraTriggerDto[];
    /** Откуда взята (Civitai, Hugging Face) — справка */
    sourceUrl: string | null;
    /** Есть ли файл в ComfyUI; null — ComfyUI не ответил (не проверяли) */
    fileExists: boolean | null;
    createdAt: string;
    updatedAt: string;
}

/** Файлы в папках LoRA ComfyUI; null — ComfyUI не ответил */
/** Файл в папке ComfyUI: имя (как в нодах), путь на диске и размер (байт); нет — ComfyUI не отдал */
export interface ComfyFileDto {
    name: string;
    path: string | null;
    size: number | null;
}

/** Файлы папки ComfyUI для выбора (LoRA, версии весов); null — ComfyUI не отвечает */
export interface ComfyFilesDto {
    files: ComfyFileDto[] | null;
}

export type ModelLoraFilesDto = ComfyFilesDto;

/**
 * LoRA в выборе для генерации — загруженные и обученные выглядят одинаково.
 * available = false — выбрать нельзя (reason — почему)
 */
export interface LoraOptionDto {
    kind: "MODEL" | "PERSONA";
    id: string;
    name: string;
    note: string | null;
    /** Сила по умолчанию */
    strength: number;
    triggers: LoraTriggerDto[];
    /** Обученная: чья персона (имя) — для подписи в списке; загруженная — null */
    personaId: string | null;
    personaName: string | null;
    available: boolean;
    /** Почему выбрать нельзя: нет файла в ComfyUI / ещё учится и чекпоинтов нет */
    reason: "noFile" | "noCheckpoint" | null;
}
