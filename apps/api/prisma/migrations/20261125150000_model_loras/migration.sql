-- Загруженные LoRA (описание файлов из папки LoRA ComfyUI), по семействам моделей
CREATE TABLE "model_loras" (
    "id" TEXT NOT NULL,
    "family" TEXT NOT NULL,
    "file" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "strength" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "triggers" JSONB NOT NULL DEFAULT '[]',
    "sourceUrl" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "model_loras_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "model_loras_family_file_key" ON "model_loras"("family", "file");
CREATE INDEX "model_loras_family_idx" ON "model_loras"("family");
