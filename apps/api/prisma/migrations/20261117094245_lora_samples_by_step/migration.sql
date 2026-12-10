/*
  Warnings:

  - You are about to drop the column `checkpointId` on the `lora_samples` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[versionId,step,promptIndex]` on the table `lora_samples` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `step` to the `lora_samples` table without a default value. This is not possible if the table is not empty.
  - Added the required column `versionId` to the `lora_samples` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "lora_samples" DROP CONSTRAINT "lora_samples_checkpointId_fkey";

-- DropIndex
DROP INDEX "lora_samples_checkpointId_idx";

-- DropIndex
DROP INDEX "lora_samples_checkpointId_promptIndex_key";

-- AlterTable
ALTER TABLE "lora_samples" DROP COLUMN "checkpointId",
ADD COLUMN     "step" INTEGER NOT NULL,
ADD COLUMN     "versionId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "lora_samples_versionId_idx" ON "lora_samples"("versionId");

-- CreateIndex
CREATE UNIQUE INDEX "lora_samples_versionId_step_promptIndex_key" ON "lora_samples"("versionId", "step", "promptIndex");

-- AddForeignKey
ALTER TABLE "lora_samples" ADD CONSTRAINT "lora_samples_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "lora_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
