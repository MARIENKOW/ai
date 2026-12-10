-- AlterTable
ALTER TABLE "ai_model_settings" ADD COLUMN     "paramsVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ai_model_params" (
    "modelId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB,
    "locked" BOOLEAN,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_model_params_pkey" PRIMARY KEY ("modelId","key")
);

-- CreateTable
CREATE TABLE "ai_model_admin_params" (
    "adminId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_model_admin_params_pkey" PRIMARY KEY ("adminId","modelId","key")
);

-- CreateIndex
CREATE INDEX "ai_model_admin_params_modelId_idx" ON "ai_model_admin_params"("modelId");

-- AddForeignKey
ALTER TABLE "ai_model_admin_params" ADD CONSTRAINT "ai_model_admin_params_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;
