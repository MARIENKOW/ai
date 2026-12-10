-- AlterTable
ALTER TABLE "lora_versions" ADD COLUMN     "error" TEXT,
ADD COLUMN     "errorData" JSONB,
ADD COLUMN     "lastStep" INTEGER NOT NULL DEFAULT 0;
