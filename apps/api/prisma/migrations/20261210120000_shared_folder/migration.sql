-- «Запас» персоны → «Общая папка» админа (фото без персоны, одна на админа)

-- AlterEnum: значение переименовываем — строки «Запаса» сразу становятся SHARED
ALTER TYPE "DatasetKind" RENAME VALUE 'RESERVE' TO 'SHARED';

-- AlterTable
ALTER TABLE "persona_datasets" ALTER COLUMN "personaId" DROP NOT NULL;
ALTER TABLE "persona_datasets" ADD COLUMN     "ownerId" TEXT;

-- Владелец «Запаса» — владелец его персоны
UPDATE "persona_datasets" AS d
SET "ownerId" = p."ownerId"
FROM "personas" AS p
WHERE d."personaId" = p."id" AND d."kind" = 'SHARED';

-- Одна папка на админа: основная — самая старая, фото остальных «Запасов» переносим в неё
CREATE TEMP TABLE "_shared_main" AS
SELECT DISTINCT ON ("ownerId") "id", "ownerId"
FROM "persona_datasets"
WHERE "kind" = 'SHARED' AND "ownerId" IS NOT NULL
ORDER BY "ownerId", "createdAt", "id";

UPDATE "dataset_images" AS i
SET "datasetId" = m."id"
FROM "persona_datasets" AS d
JOIN "_shared_main" AS m ON m."ownerId" = d."ownerId"
WHERE i."datasetId" = d."id" AND d."kind" = 'SHARED' AND d."id" <> m."id";

-- Порядок в папке — по времени добавления фото
UPDATE "dataset_images" AS i
SET "position" = r."rn" - 1
FROM (
    SELECT i2."id", ROW_NUMBER() OVER (PARTITION BY i2."datasetId" ORDER BY i2."createdAt", i2."id") AS "rn"
    FROM "dataset_images" AS i2
    JOIN "_shared_main" AS m ON m."id" = i2."datasetId"
) AS r
WHERE i."id" = r."id";

-- Лишние «Запасы» (их фото уже в основной папке); «Запас» без персоны-владельца — тоже
UPDATE "loras" SET "datasetId" = NULL
WHERE "datasetId" IN (
    SELECT "id" FROM "persona_datasets"
    WHERE "kind" = 'SHARED' AND "id" NOT IN (SELECT "id" FROM "_shared_main")
      AND NOT EXISTS (SELECT 1 FROM "dataset_images" WHERE "datasetId" = "persona_datasets"."id")
);
DELETE FROM "persona_datasets"
WHERE "kind" = 'SHARED' AND "id" NOT IN (SELECT "id" FROM "_shared_main")
  AND NOT EXISTS (SELECT 1 FROM "dataset_images" WHERE "datasetId" = "persona_datasets"."id");

-- Основная папка больше не принадлежит персоне
UPDATE "persona_datasets"
SET "personaId" = NULL, "name" = 'Shared'
WHERE "id" IN (SELECT "id" FROM "_shared_main");

DROP TABLE "_shared_main";

-- CreateIndex (после слияния: одна папка на админа)
CREATE UNIQUE INDEX "persona_datasets_ownerId_kind_key" ON "persona_datasets"("ownerId", "kind");
