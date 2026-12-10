-- Сила по умолчанию у обученных LoRA (как у загруженных)
ALTER TABLE "loras" ADD COLUMN "strength" DOUBLE PRECISION NOT NULL DEFAULT 1;

-- LoRA стиля RealisticSnapshot (раньше — настройка «сила LoRA» в реестре Krea 2) —
-- теперь загруженная LoRA семейства krea2. Сила 0,6 — как в рабочем воркфлоу
INSERT INTO "model_loras" ("id", "family", "file", "name", "note", "strength", "triggers", "updatedAt")
VALUES (
    gen_random_uuid()::text,
    'krea2',
    'RealisticSnapshotKrea2V2.safetensors',
    'Realistic Snapshot',
    'Стиль «реалистичный снимок» для Krea 2 (Civitai: Realistic Snapshot Krea2 V2)',
    0.6,
    '[]',
    CURRENT_TIMESTAMP
)
ON CONFLICT ("family", "file") DO NOTHING;
