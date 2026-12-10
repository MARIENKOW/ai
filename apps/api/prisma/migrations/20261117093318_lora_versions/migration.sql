-- CreateEnum
CREATE TYPE "LoraStatus" AS ENUM ('TRAINING', 'READY', 'FAILED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "FileEntityType" ADD VALUE 'LORA_SAMPLE';

-- AlterEnum
ALTER TYPE "TaskType" ADD VALUE 'TRAIN_LORA';

-- CreateTable
CREATE TABLE "lora_versions" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "LoraStatus" NOT NULL DEFAULT 'TRAINING',
    "modelId" TEXT NOT NULL,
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
    "selectedStep" INTEGER,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lora_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lora_checkpoints" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "file" TEXT NOT NULL,
    "size" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lora_checkpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lora_samples" (
    "id" TEXT NOT NULL,
    "checkpointId" TEXT NOT NULL,
    "promptIndex" INTEGER NOT NULL,
    "imageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lora_samples_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lora_versions_jobName_key" ON "lora_versions"("jobName");

-- CreateIndex
CREATE INDEX "lora_versions_modelId_idx" ON "lora_versions"("modelId");

-- CreateIndex
CREATE INDEX "lora_versions_datasetId_idx" ON "lora_versions"("datasetId");

-- CreateIndex
CREATE INDEX "lora_versions_taskId_idx" ON "lora_versions"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "lora_versions_modelId_version_key" ON "lora_versions"("modelId", "version");

-- CreateIndex
CREATE INDEX "lora_checkpoints_versionId_idx" ON "lora_checkpoints"("versionId");

-- CreateIndex
CREATE UNIQUE INDEX "lora_checkpoints_versionId_step_key" ON "lora_checkpoints"("versionId", "step");

-- CreateIndex
CREATE UNIQUE INDEX "lora_samples_imageId_key" ON "lora_samples"("imageId");

-- CreateIndex
CREATE INDEX "lora_samples_checkpointId_idx" ON "lora_samples"("checkpointId");

-- CreateIndex
CREATE UNIQUE INDEX "lora_samples_checkpointId_promptIndex_key" ON "lora_samples"("checkpointId", "promptIndex");

-- AddForeignKey
ALTER TABLE "lora_versions" ADD CONSTRAINT "lora_versions_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "persona_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lora_versions" ADD CONSTRAINT "lora_versions_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "persona_datasets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lora_versions" ADD CONSTRAINT "lora_versions_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lora_checkpoints" ADD CONSTRAINT "lora_checkpoints_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "lora_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lora_samples" ADD CONSTRAINT "lora_samples_checkpointId_fkey" FOREIGN KEY ("checkpointId") REFERENCES "lora_checkpoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lora_samples" ADD CONSTRAINT "lora_samples_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
