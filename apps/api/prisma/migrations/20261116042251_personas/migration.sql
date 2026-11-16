-- CreateEnum
CREATE TYPE "DatasetImageSource" AS ENUM ('UPLOAD', 'GENERATED', 'AUGMENTED');

-- CreateEnum
CREATE TYPE "ModelPurpose" AS ENUM ('PHOTO', 'VIDEO', 'OTHER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "FileEntityType" ADD VALUE 'PERSONA_AVATAR';
ALTER TYPE "FileEntityType" ADD VALUE 'DATASET_ORIGINAL';
ALTER TYPE "FileEntityType" ADD VALUE 'DATASET_TRAIN';

-- CreateTable
CREATE TABLE "ai_model_settings" (
    "modelId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_model_settings_pkey" PRIMARY KEY ("modelId")
);

-- CreateTable
CREATE TABLE "ai_model_defaults" (
    "capability" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_model_defaults_pkey" PRIMARY KEY ("capability")
);

-- CreateTable
CREATE TABLE "personas" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "ownerId" TEXT NOT NULL,
    "avatarId" TEXT,
    "isCopy" BOOLEAN NOT NULL DEFAULT false,
    "copiedFromEmail" TEXT,
    "copiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "personas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "persona_datasets" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "personaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persona_datasets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dataset_images" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "originalId" TEXT NOT NULL,
    "trainId" TEXT,
    "caption" TEXT,
    "source" "DatasetImageSource" NOT NULL DEFAULT 'UPLOAD',
    "similarity" DOUBLE PRECISION,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dataset_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "persona_models" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "purpose" "ModelPurpose" NOT NULL DEFAULT 'PHOTO',
    "baseModelId" TEXT NOT NULL,
    "personaId" TEXT NOT NULL,
    "datasetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persona_models_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "personas_avatarId_key" ON "personas"("avatarId");

-- CreateIndex
CREATE INDEX "personas_ownerId_idx" ON "personas"("ownerId");

-- CreateIndex
CREATE INDEX "persona_datasets_personaId_idx" ON "persona_datasets"("personaId");

-- CreateIndex
CREATE UNIQUE INDEX "dataset_images_originalId_key" ON "dataset_images"("originalId");

-- CreateIndex
CREATE UNIQUE INDEX "dataset_images_trainId_key" ON "dataset_images"("trainId");

-- CreateIndex
CREATE INDEX "dataset_images_datasetId_position_idx" ON "dataset_images"("datasetId", "position");

-- CreateIndex
CREATE INDEX "persona_models_personaId_idx" ON "persona_models"("personaId");

-- CreateIndex
CREATE INDEX "persona_models_datasetId_idx" ON "persona_models"("datasetId");

-- AddForeignKey
ALTER TABLE "personas" ADD CONSTRAINT "personas_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personas" ADD CONSTRAINT "personas_avatarId_fkey" FOREIGN KEY ("avatarId") REFERENCES "Image"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persona_datasets" ADD CONSTRAINT "persona_datasets_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dataset_images" ADD CONSTRAINT "dataset_images_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "persona_datasets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dataset_images" ADD CONSTRAINT "dataset_images_originalId_fkey" FOREIGN KEY ("originalId") REFERENCES "Image"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dataset_images" ADD CONSTRAINT "dataset_images_trainId_fkey" FOREIGN KEY ("trainId") REFERENCES "Image"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persona_models" ADD CONSTRAINT "persona_models_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "personas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persona_models" ADD CONSTRAINT "persona_models_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "persona_datasets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
