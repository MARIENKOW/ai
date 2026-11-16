-- AlterEnum
ALTER TYPE "TaskType" ADD VALUE 'DESCRIBE_DATASET_IMAGES';

-- AlterTable
ALTER TABLE "dataset_images" ADD COLUMN     "captionMeta" JSONB;
