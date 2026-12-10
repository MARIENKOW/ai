-- Версии весов моделей со слотами — только в базе: порядок, первая — основная
ALTER TABLE "ai_model_versions" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

-- Добавленные раньше на сайте — после перенесённых из кода
UPDATE "ai_model_versions" SET "position" = 100 WHERE "modelId" = 'krea2-turbo';

-- Версии Krea 2 из кода (registry/krea2-turbo) — с теми же id: настройки и задачи не ломаются.
-- Основная — Turbo INT8. Turbo: 8 шагов (до 30), cfg 1 (до 5), расширитель вкл.;
-- Raw: 28 шагов (до 80), cfg 4,5 (до 10), расширитель выкл.
INSERT INTO "ai_model_versions"
    ("id", "modelId", "key", "label", "description", "files", "settings", "position", "updatedAt")
VALUES
    (gen_random_uuid()::text, 'krea2-turbo', 'int8', 'Turbo INT8 (сжатая)',
     'Krea 2 Turbo, сжатая INT8: 8 шагов, cfg 1. Основная версия.',
     '{"model": "krea2_turbo_int8_convrot.safetensors", "clip": "qwen3vl_4b_fp8_scaled.safetensors", "vae": "qwen_image_vae.safetensors"}',
     '{"steps": {"default": 8, "max": 30}, "cfg": {"default": 1, "max": 5}, "upsampler": {"default": true}}',
     0, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'krea2-turbo', 'bf16', 'Turbo BF16 (полная)',
     'Krea 2 Turbo без сжатия: 8 шагов, cfg 1.',
     '{"model": "krea2_turbo_bf16.safetensors", "clip": "qwen3vl_4b_fp8_scaled.safetensors", "vae": "qwen_image_vae.safetensors"}',
     '{"steps": {"default": 8, "max": 30}, "cfg": {"default": 1, "max": 5}, "upsampler": {"default": true}}',
     1, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'krea2-turbo', 'fp8', 'Turbo FP8 (сжатая)',
     'Krea 2 Turbo, FP8 — для RTX 40/50.',
     '{"model": "krea2_turbo_fp8_scaled.safetensors", "clip": "qwen3vl_4b_fp8_scaled.safetensors", "vae": "qwen_image_vae.safetensors"}',
     '{"steps": {"default": 8, "max": 30}, "cfg": {"default": 1, "max": 5}, "upsampler": {"default": true}}',
     2, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'krea2-turbo', 'gonzalomo-v4-fp8', 'GonzaLomo Krea 2 v4.0 (FP8)',
     'Доработка сообщества (фотореализм). Автор: 4–8 шагов, cfg 1.',
     '{"model": "gonzaLomoKrea2_v40_fp8.safetensors", "clip": "qwen3vl_4b_fp8_scaled.safetensors", "vae": "qwen_image_vae.safetensors"}',
     '{"steps": {"default": 8, "max": 30}, "cfg": {"default": 1, "max": 5}, "upsampler": {"default": true}}',
     3, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'krea2-turbo', 'bss-desirex4-int8', 'BSS DesireX4 Amateur (INT8)',
     'Доработка сообщества. Настройки как у Turbo.',
     '{"model": "BSS_DesireX4_Amateur_INT8_ConvRot.safetensors", "clip": "qwen3vl_4b_fp8_scaled.safetensors", "vae": "qwen_image_vae.safetensors"}',
     '{"steps": {"default": 8, "max": 30}, "cfg": {"default": 1, "max": 5}, "upsampler": {"default": true}}',
     4, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'krea2-turbo', 'raw-bf16', 'Raw BF16 (полная, не ускоренная)',
     'Базовая Krea 2 без дистилляции: 28 шагов, cfg 4,5, работает негатив. Медленнее Turbo в разы; на ней учат LoRA.',
     '{"model": "krea2_raw_bf16.safetensors", "clip": "qwen3vl_4b_fp8_scaled.safetensors", "vae": "qwen_image_vae.safetensors"}',
     '{"steps": {"default": 28, "max": 80}, "cfg": {"default": 4.5, "max": 10}, "upsampler": {"default": false}}',
     5, CURRENT_TIMESTAMP)
ON CONFLICT ("modelId", "key") DO NOTHING;
