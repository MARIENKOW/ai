/** Обычные запросы к ComfyUI (статус, история, загрузка картинки) */
export const COMFYUI_REQUEST_TIMEOUT_MS = 15_000;
/** Скачивание готовой картинки */
export const COMFYUI_DOWNLOAD_TIMEOUT_MS = 60_000;
/** Предел одного запуска воркфлоу (на Mac генерация медленная) */
export const COMFYUI_RUN_TIMEOUT_MS = 30 * 60_000;
/** Ожидание подключения WebSocket */
export const COMFYUI_WS_CONNECT_TIMEOUT_MS = 10_000;
/** Если WebSocket оборвался — проверяем историю с таким шагом */
export const COMFYUI_POLL_INTERVAL_MS = 2_000;
/**
 * После «готово» по WebSocket ComfyUI пишет историю не мгновенно (сигнал уходит раньше записи) —
 * ждём её появления с таким шагом и пределом
 */
export const COMFYUI_HISTORY_WAIT_MS = 15_000;
export const COMFYUI_HISTORY_POLL_MS = 250;
/**
 * ComfyUI перестал отвечать посреди работы: столько попыток переподключиться с таким шагом
 * (в браузере — «попытка 1 из 3 через 10 с»), после последней — ошибка «ComfyUI не отвечает»
 */
export const COMFYUI_RECONNECT_ATTEMPTS = 3;
export const COMFYUI_RECONNECT_DELAY_MS = 10_000;
/** Быстрая проверка «ComfyUI жив?» (попытка переподключения, «Проверить сейчас», перед запуском) */
export const COMFYUI_PROBE_TIMEOUT_MS = 5_000;
/** Сколько раз подряд задание должно «не найтись», чтобы считать его потерянным (не гонка) */
export const COMFYUI_LOST_CHECKS = 2;
/** Сколько раз перезапустить потерянное задание (ComfyUI перезапускали) */
export const COMFYUI_LOST_RESUBMITS = 1;
/** Сколько текста ответа ComfyUI сохраняем в ошибке */
export const COMFYUI_ERROR_BODY_MAX = 4_000;
