-- LoRA без «моделей» и версий: одна запись Lora = одно обучение.
-- Старые модели персон и версии LoRA удалены пользователем — данные не переносим.

-- Тестовые фото старых версий (записи Image; файлы уже не нужны)
DELETE FROM "Image" WHERE "id" IN (SELECT "imageId" FROM "lora_samples");

-- DropTable
DROP TABLE "lora_samples";
DROP TABLE "lora_checkpoints";
DROP TABLE "lora_versions";
DROP TABLE "persona_models";

-- DropEnum
DROP TYPE "ModelPurpose";

-- CreateTable
CREATE TABLE "loras" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "status" "LoraStatus" NOT NULL DEFAULT 'TRAINING',
    "personaId" TEXT NOT NULL,
    "baseModelId" TEXT NOT NULL,
    "triggerWord" TEXT NOT NULL,
    "trainer" TEXT NOT NULL DEFAULT 'ai-toolkit',
    "datasetId" TEXT,
    "datasetName" TEXT NOT NULL,
    "images" JSONB NOT NULL,
    "imageCount" INTEGER NOT NULL,
    "config" JSONB NOT NULL,
    "samplePrompts" JSONB NOT NULL,
    "taskId" TEXT,
    "jobId" TEXT,
    "jobName" TEXT NOT NULL,
    "totalSteps" INTEGER NOT NULL,
    "lastStep" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "errorData" JSONB,
    "selectedStep" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "loras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lora_checkpoints" (
    "id" TEXT NOT NULL,
    "loraId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "file" TEXT NOT NULL,
    "size" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lora_checkpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lora_samples" (
    "id" TEXT NOT NULL,
    "loraId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "promptIndex" INTEGER NOT NULL,
    "imageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lora_samples_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "loras_jobName_key" ON "loras"("jobName");
CREATE INDEX "loras_personaId_idx" ON "loras"("personaId");
CREATE INDEX "loras_datasetId_idx" ON "loras"("datasetId");
CREATE INDEX "loras_taskId_idx" ON "loras"("taskId");
CREATE INDEX "lora_checkpoints_loraId_idx" ON "lora_checkpoints"("loraId");
CREATE UNIQUE INDEX "lora_checkpoints_loraId_step_key" ON "lora_checkpoints"("loraId", "step");
CREATE UNIQUE INDEX "lora_samples_imageId_key" ON "lora_samples"("imageId");
CREATE INDEX "lora_samples_loraId_idx" ON "lora_samples"("loraId");
CREATE UNIQUE INDEX "lora_samples_loraId_step_promptIndex_key" ON "lora_samples"("loraId", "step", "promptIndex");
