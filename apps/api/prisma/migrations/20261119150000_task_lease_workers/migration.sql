-- Аренда задач: кто держит задачу (единая очередь в Postgres вместо BullMQ)
ALTER TABLE "tasks" ADD COLUMN     "workerId" TEXT;

-- Очередь: забор по порядку создания
CREATE INDEX "tasks_status_createdAt_idx" ON "tasks"("status", "createdAt");

-- Исполнители задач и их пульс
CREATE TABLE "task_workers" (
    "id" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "pid" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heartbeatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_workers_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "task_workers_heartbeatAt_idx" ON "task_workers"("heartbeatAt");
