-- Версии весов, добавленные на сайте
CREATE TABLE "ai_model_versions" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "files" JSONB NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "sourceUrl" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_model_versions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ai_model_versions_modelId_key_key" ON "ai_model_versions"("modelId", "key");
CREATE INDEX "ai_model_versions_modelId_idx" ON "ai_model_versions"("modelId");

-- «Krea 2 Raw» (krea2-raw) стала версией весов raw-bf16 модели Krea 2 (krea2-turbo).
-- Настройки теперь хранятся по версиям: «модель@версия». Значения Raw — к версии raw-bf16.
-- Выбор версии и обучение (train*) — общие для модели: остаются значения Krea 2 (Turbo)
UPDATE "ai_model_params" SET "modelId" = 'krea2-turbo@raw-bf16'
WHERE "modelId" = 'krea2-raw' AND "key" <> 'weights' AND "key" NOT LIKE 'train%';
DELETE FROM "ai_model_params" WHERE "modelId" = 'krea2-raw';

UPDATE "ai_model_admin_params" SET "modelId" = 'krea2-turbo@raw-bf16'
WHERE "modelId" = 'krea2-raw' AND "key" <> 'weights' AND "key" NOT LIKE 'train%';
DELETE FROM "ai_model_admin_params" WHERE "modelId" = 'krea2-raw';

-- Raw была включена — Krea 2 тоже включена
UPDATE "ai_model_settings" SET "enabled" = true
WHERE "modelId" = 'krea2-turbo'
  AND EXISTS (SELECT 1 FROM "ai_model_settings" WHERE "modelId" = 'krea2-raw' AND "enabled" = true);
INSERT INTO "ai_model_settings" ("modelId", "enabled", "paramsVersion", "updatedAt")
SELECT 'krea2-turbo', true, 0, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "ai_model_settings" WHERE "modelId" = 'krea2-raw' AND "enabled" = true)
  AND NOT EXISTS (SELECT 1 FROM "ai_model_settings" WHERE "modelId" = 'krea2-turbo');
DELETE FROM "ai_model_settings" WHERE "modelId" = 'krea2-raw';

UPDATE "ai_model_defaults" SET "modelId" = 'krea2-turbo' WHERE "modelId" = 'krea2-raw';

-- LoRA, обученные / привязанные к Raw, — к Krea 2
UPDATE "loras" SET "baseModelId" = 'krea2-turbo' WHERE "baseModelId" = 'krea2-raw';
