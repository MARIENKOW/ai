-- Снимок генерации фото теперь хранит LoRA (generation.loras). У фото, сделанных раньше,
-- берём их из параметров задачи (tasks.params.loraFiles: kind, id, name, file, strength)
UPDATE "dataset_images" AS di
SET "generation" = di."generation" || jsonb_build_object('loras', t."params"->'loraFiles')
FROM "tasks" AS t
WHERE di."generation" IS NOT NULL
  AND NOT (di."generation" ? 'loras')
  AND t."id" = di."generation"->>'taskId'
  AND jsonb_typeof(t."params"->'loraFiles') = 'array';
