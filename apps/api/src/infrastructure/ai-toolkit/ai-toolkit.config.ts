/** Обычные запросы к AI-Toolkit (статус, задачи, файлы) */
export const AITOOLKIT_REQUEST_TIMEOUT_MS = 15_000;
/** Быстрая проверка «AI-Toolkit жив?» (статус, перед запуском обучения) */
export const AITOOLKIT_PROBE_TIMEOUT_MS = 5_000;
/** Загрузка набора фото (много файлов одним запросом) */
export const AITOOLKIT_UPLOAD_TIMEOUT_MS = 5 * 60_000;
/** Скачивание файла (LoRA до сотен МБ, тестовые фото) */
export const AITOOLKIT_DOWNLOAD_TIMEOUT_MS = 10 * 60_000;
/** Сколько текста ответа AI-Toolkit сохраняем в ошибке */
export const AITOOLKIT_ERROR_BODY_MAX = 4_000;
