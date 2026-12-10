/** Воркфлоу в API-формате ComfyUI: id ноды → нода */
export type ComfyWorkflow = Record<string, ComfyNode>;

export interface ComfyNode {
    class_type: string;
    inputs: Record<string, unknown>;
    _meta?: { title?: string };
}

/** Картинка, которую сохранил ComfyUI (адрес для /view) */
export interface ComfyImageRef {
    filename: string;
    subfolder: string;
    type: string;
    /** Нода, которая её сохранила */
    nodeId: string;
}

/** Ход выполнения: шаг сэмплера в текущей ноде */
export interface ComfyProgress {
    nodeId: string | null;
    value: number;
    max: number;
}

export interface ComfyRunOptions {
    signal?: AbortSignal;
    onProgress?: (progress: ComfyProgress) => void;
    /** Нода начала выполняться (null — всё закончено) */
    onNode?: (nodeId: string | null) => void;
    /**
     * Перед отправкой: id задания выбираем сами и сохраняем ДО отправки. Упадёт процесс
     * между отправкой и ответом — после перезапуска задание найдётся по этому id (не дубль)
     */
    beforeSubmit?: (promptId: string) => Promise<void>;
    /** Задание принято ComfyUI — id сохраняют, чтобы после перезапуска API забрать результат */
    onQueued?: (promptId: string) => void;
    /** Связь с ComfyUI пропала (попытка N из M в nextAt) / вернулась — жёлтое «ComfyUI не отвечает…» */
    onConnection?: (connection: ComfyConnection) => void;
    /**
     * «Проверить сейчас» из браузера: подписка на внеочередную проверку, пока ждём ComfyUI.
     * Слушатель отвечает, жив ли ComfyUI; таймер и счётчик попыток не трогает. Возвращает отписку.
     */
    onProbe?: (listener: () => Promise<boolean>) => () => void;
    /**
     * Где SaveImage сохраняет картинку этого задания (наше уникальное имя). Если ComfyUI
     * перезапускали и он забыл задание — сначала ищем готовый файл по имени, а не делаем заново
     */
    output?: { subfolder: string; prefix: string };
}

/** Состояние связи с ComfyUI во время ожидания (ждём бесконечно, проверяя сами) */
export type ComfyConnection =
    | {
          state: "lost";
          /** С какого момента нет связи (мс, время сервера) */
          since: number;
          /** Номер следующей проверки (с 1) */
          attempt: number;
          /** Когда будет эта проверка (мс, время сервера) */
          nextAt: number;
      }
    | { state: "restored" };

export interface ComfyRunResult {
    promptId: string;
    images: ComfyImageRef[];
    /** Текст из нод-выводов (Preview as Text и т.п.) — например, описание фото */
    texts: string[];
}

// ── Ответы API ComfyUI (только используемые поля) ──────────────────────────

export interface ComfySystemStats {
    system?: {
        comfyui_version?: string;
        os?: string;
        python_version?: string;
        ram_total?: number;
        ram_free?: number;
    };
    devices?: {
        name?: string;
        type?: string;
        vram_total?: number;
        vram_free?: number;
    }[];
}

export interface ComfyQueue {
    queue_running?: unknown[];
    queue_pending?: unknown[];
}

export interface ComfyPromptResponse {
    prompt_id?: string;
    number?: number;
    error?: unknown;
    node_errors?: Record<string, unknown>;
}

export interface ComfyHistoryEntry {
    status?: {
        status_str?: string;
        completed?: boolean;
        messages?: [string, Record<string, unknown>][];
    };
    outputs?: Record<
        string,
        {
            images?: { filename: string; subfolder?: string; type?: string }[];
            /** Preview as Text (PreviewAny): ui.text */
            text?: string[];
        }
    >;
}

export interface ComfyUploadResponse {
    name: string;
    subfolder?: string;
    type?: string;
}
