-- AlterEnum
ALTER TYPE "TaskType" ADD VALUE 'GENERATE_DATASET_IMAGES';

-- AlterTable
ALTER TABLE "dataset_images" ADD COLUMN     "generation" JSONB;

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "skipItems" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
