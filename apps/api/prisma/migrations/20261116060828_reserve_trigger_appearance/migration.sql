-- CreateEnum
CREATE TYPE "DatasetKind" AS ENUM ('REGULAR', 'RESERVE');

-- DropIndex
DROP INDEX "persona_datasets_personaId_idx";

-- AlterTable
ALTER TABLE "persona_datasets" ADD COLUMN     "kind" "DatasetKind" NOT NULL DEFAULT 'REGULAR';

-- AlterTable
ALTER TABLE "persona_models" ADD COLUMN     "triggerWord" TEXT;

-- AlterTable
ALTER TABLE "personas" ADD COLUMN     "appearance" JSONB;

-- CreateIndex
CREATE INDEX "persona_datasets_personaId_kind_idx" ON "persona_datasets"("personaId", "kind");
