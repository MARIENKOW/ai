import {
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@/generated/prisma";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { ValidationException } from "@/common/exception/validation.exception";
import { AdminActor } from "@/modules/auth/auth.type";
import {
    assertPersonaAccess,
    personaAccessWhere,
} from "@/modules/persona/persona.access";
import { addDatasetImages } from "@/modules/persona/dataset/dataset.storage";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { TaskService } from "@/modules/task/task.service";
import { I18nService } from "nestjs-i18n";
import { MessageStructure } from "@myorg/shared/i18n";
import {
    datasetImageInclude,
    datasetInclude,
    DatasetWithCover,
    mapDataset,
    mapDatasetDetails,
    mapDatasetImage,
    parseConfig,
} from "@/modules/persona/dataset/dataset.mapper";
import {
    AiCapability,
    AiModelConfig,
    DatasetImageCaptionMetaDto,
    DatasetImageDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
    SharedPhotosDto,
    TaskDto,
} from "@myorg/shared/dto";
import {
    AugmentDatasetImagesDtoOutput,
    CreatePersonaDatasetDtoOutput,
    DescribeDatasetImagesDtoOutput,
    GenerateDatasetImagesDtoOutput,
    MoveDatasetImagesDtoOutput,
    MoveSharedPhotosDtoOutput,
    UpdateDatasetImageDtoOutput,
    UpdatePersonaDatasetDtoOutput,
} from "@myorg/shared/form";
import { workflowFor } from "@/modules/ai-models/registry/workflow";
import { AiModelParamsService } from "@/modules/ai-models/ai-model-params.service";
import { LoraPicksService } from "@/modules/ai-models/lora-picks.service";

@Injectable()
export class DatasetService {
    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private aiModels: AiModelsService,
        private aiParams: AiModelParamsService,
        private tasks: TaskService,
        private i18n: I18nService<MessageStructure>,
        private loraPicks: LoraPicksService,
    ) {}

    // ── Наборы ────────────────────────────────────────────────────────────────

    async getAll(
        actor: AdminActor,
        personaId: string,
    ): Promise<PersonaDatasetDto[]> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        const datasets = await this.prisma.personaDataset.findMany({
            where: { personaId },
            include: datasetInclude,
            orderBy: { createdAt: "asc" },
        });
        return datasets.map(mapDataset);
    }

    async get(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<PersonaDatasetDetailsDto> {
        const dataset = await this.find(actor, personaId, id);
        const images = await this.prisma.datasetImage.findMany({
            where: { datasetId: id },
            include: datasetImageInclude,
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        });
        return mapDatasetDetails(dataset, images);
    }

    async create(
        actor: AdminActor,
        personaId: string,
        { name, note }: CreatePersonaDatasetDtoOutput,
    ): Promise<PersonaDatasetDto> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        const dataset = await this.prisma.personaDataset.create({
            data: { personaId, name, note: note || null },
            include: datasetInclude,
        });
        return mapDataset(dataset);
    }

    async update(
        actor: AdminActor,
        personaId: string,
        id: string,
        { name, note, updatedAt }: UpdatePersonaDatasetDtoOutput,
    ): Promise<PersonaDatasetDto> {
        await this.find(actor, personaId, id);

        // Защита от одновременной правки — как у персоны
        const { count } = await this.prisma.personaDataset.updateMany({
            where: { id, updatedAt: new Date(updatedAt) },
            data: {
                ...(name !== undefined && { name }),
                ...(note !== undefined && { note: note || null }),
            },
        });
        if (count === 0) throw new ConflictException("dataset.conflict");

        return mapDataset(await this.find(actor, personaId, id));
    }

    /** Удаляет набор с фото и файлами; модели персоны остаются, у них просто пропадает набор */
    async delete(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<void> {
        await this.find(actor, personaId, id);
        await this.assertNotGenerating(id);
        const { images, imageIds } = await this.collectImages({
            datasetId: id,
        });

        await this.prisma.$transaction([
            // DatasetImage держит оригинал с onDelete: Restrict — удаляем его первым
            this.prisma.datasetImage.deleteMany({ where: { datasetId: id } }),
            // LoRA остаются со снимком набора — связь просто обнуляем
            this.prisma.lora.updateMany({
                where: { datasetId: id },
                data: { datasetId: null },
            }),
            this.prisma.personaDataset.delete({ where: { id } }),
            this.prisma.image.deleteMany({ where: { id: { in: imageIds } } }),
        ]);

        await this.image.removeFiles(images);
    }

    // ── Генерация ─────────────────────────────────────────────────────────────

    /**
     * «Сгенерировать» в набор: проверяет набор, место и модель, ставит задачу.
     * Фото добавляет обработчик задачи (generate-dataset-images.handler.ts) по мере готовности.
     */
    async generate(
        actor: AdminActor,
        personaId: string,
        id: string,
        body: GenerateDatasetImagesDtoOutput,
    ): Promise<TaskDto> {
        await this.find(actor, personaId, id);
        const targetId = body.datasetId ?? id;
        // Набор назначения («Запас») — той же персоны, иначе 404
        if (targetId !== id) await this.find(actor, personaId, targetId);

        const modelId = await this.pickModel("TEXT_TO_IMAGE", body.modelId);
        if (!modelId) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { modelId: ["form.generate.noModel"] },
            });
        }

        // ComfyUI закрыт — TaskService.create скажет сразу (assertCanStart обработчика)
        return this.tasks.create(
            actor,
            "GENERATE_DATASET_IMAGES",
            {
                ...body,
                datasetId: targetId,
                modelId,
                config: await this.configFor(
                    actor,
                    modelId,
                    "TEXT_TO_IMAGE",
                    body.config,
                    body.settings,
                ),
                // Выбранные LoRA — снимком (файл и сила); «Повторить» повторит задачу с этим снимком
                loraFiles: await this.loraPicks.resolve(
                    actor,
                    personaId,
                    modelId,
                    "TEXT_TO_IMAGE",
                    body.loras,
                ),
            },
            personaId,
        );
    }

    /**
     * «Дополнить»: новые фото той же персоны по 1–4 её фото (модель правки
     * по фото). Это та же задача генерации, только с referenceIds — фото придут с пометкой
     * AUGMENTED. Куда класть — этот набор или «Запас».
     */
    async augment(
        actor: AdminActor,
        personaId: string,
        id: string,
        body: AugmentDatasetImagesDtoOutput,
    ): Promise<TaskDto> {
        await this.find(actor, personaId, id);
        // Референсы — фото этой персоны (обычно из этого набора; «Повторить» может прийти из «Запаса»)
        const found = await this.prisma.datasetImage.count({
            where: {
                id: { in: body.referenceIds },
                dataset: { personaId },
            },
        });
        if (found !== body.referenceIds.length) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { referenceIds: ["form.augment.referencesRequired"] },
            });
        }
        const targetId = body.datasetId ?? id;
        // Набор назначения («Запас») — той же персоны, иначе 404
        if (targetId !== id) await this.find(actor, personaId, targetId);

        const modelId = await this.pickModel("IMAGE_EDIT", body.modelId);
        if (!modelId) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { modelId: ["form.augment.noModel"] },
            });
        }

        // ComfyUI закрыт — TaskService.create скажет сразу (assertCanStart обработчика)
        return this.tasks.create(
            actor,
            "GENERATE_DATASET_IMAGES",
            {
                ...body,
                datasetId: targetId,
                modelId,
                config: await this.configFor(
                    actor,
                    modelId,
                    "IMAGE_EDIT",
                    body.config,
                    body.settings,
                ),
                // Выбранные LoRA — снимком (файл и сила); «Повторить» повторит задачу с этим снимком
                loraFiles: await this.loraPicks.resolve(
                    actor,
                    personaId,
                    modelId,
                    "IMAGE_EDIT",
                    body.loras,
                ),
            },
            personaId,
        );
    }

    /**
     * «Описать фото»: одно (просмотр) или пачкой («Подписать фото»). Проверяет фото и модель,
     * при save без overwrite берёт только фото без подписи. Текст пишет обработчик задачи
     * (describe-dataset-images.handler.ts) по мере готовности.
     */
    async describe(
        actor: AdminActor,
        personaId: string,
        id: string,
        body: DescribeDatasetImagesDtoOutput,
    ): Promise<TaskDto> {
        await this.find(actor, personaId, id);
        const images = await this.prisma.datasetImage.findMany({
            where: { datasetId: id, id: { in: body.imageIds } },
            select: { id: true, caption: true },
            orderBy: { position: "asc" },
        });
        if (images.length !== body.imageIds.length) {
            throw new NotFoundException();
        }
        const targets =
            body.save && !body.overwrite
                ? images.filter((i) => !i.caption?.trim())
                : images;
        if (targets.length === 0) {
            throw new ValidationException<Record<string, unknown>>({
                root: [
                    {
                        message: this.i18n.t("tasks.error.nothingToDescribe"),
                        type: "error",
                    },
                ],
            });
        }

        const modelId = await this.pickModel("CAPTION", body.modelId);
        if (!modelId) {
            throw new ValidationException<Record<string, unknown>>({
                root: [
                    {
                        message: this.i18n.t("form.describe.noModel"),
                        type: "error",
                    },
                ],
            });
        }

        // ComfyUI закрыт — TaskService.create скажет сразу (assertCanStart обработчика)
        return this.tasks.create(
            actor,
            "DESCRIBE_DATASET_IMAGES",
            {
                ...body,
                imageIds: targets.map((i) => i.id),
                datasetId: id,
                modelId,
                config: await this.configFor(
                    actor,
                    modelId,
                    "CAPTION",
                    body.config,
                    body.settings,
                ),
            },
            personaId,
        );
    }

    /**
     * Снимок настроек модели для задачи: у «Повторить» — тот, с чем запускали (проверит
     * обработчик в assertCanStart: изменились — отказ со списком), иначе — личные значения
     * того, кто запускает (замкнутые — «по умолчанию») плюс изменения «Настроить» на этот запуск
     */
    private async configFor(
        actor: AdminActor,
        modelId: string,
        capability: AiCapability,
        snapshot?: AiModelConfig,
        settings?: AiModelConfig,
    ): Promise<AiModelConfig> {
        return (
            snapshot ??
            this.aiParams.effectiveWith(
                modelId,
                actor.admin.id,
                capability,
                settings,
            )
        );
    }

    /**
     * Выбранная модель, иначе «по умолчанию», иначе первая подходящая;
     * только подключённые к ComfyUI (для описания — с режимами подпись/промпт)
     */
    private async pickModel(
        capability: "TEXT_TO_IMAGE" | "CAPTION" | "IMAGE_EDIT",
        requested?: string,
    ): Promise<string | null> {
        const connected = (modelId: string) => {
            const model = getModel(modelId);
            return !!model && !!workflowFor(model, capability);
        };
        const usable = async (modelId?: string | null) =>
            !!modelId &&
            connected(modelId) &&
            (await this.aiModels.isAvailable(modelId, [capability]));

        if (requested) return (await usable(requested)) ? requested : null;
        const preferred = await this.aiModels.defaultFor(capability);
        if (await usable(preferred)) return preferred;
        const { models } = await this.aiModels.getAvailable(capability);
        return models.find((m) => connected(m.id))?.id ?? null;
    }

    // ── Фото ──────────────────────────────────────────────────────────────────

    /**
     * Загрузка фото вручную: в конец набора (оригиналы, копии для обучения, записи —
     * с откатом при ошибке, см. addDatasetImages).
     */
    async uploadImages(
        actor: AdminActor,
        personaId: string,
        id: string,
        files: Express.Multer.File[],
    ): Promise<DatasetImageDto[]> {
        // Набор есть и он этой персоны, иначе 404
        await this.find(actor, personaId, id);
        const created = await addDatasetImages(
            this.prisma,
            this.image,
            id,
            files,
        );
        return created.map(mapDatasetImage);
    }

    async updateImage(
        actor: AdminActor,
        personaId: string,
        id: string,
        imageId: string,
        { caption, describeTaskId }: UpdateDatasetImageDtoOutput,
    ): Promise<DatasetImageDto> {
        await this.find(actor, personaId, id);
        await this.findImage(id, imageId);
        const captionMeta = describeTaskId
            ? await this.describedMeta(
                  personaId,
                  describeTaskId,
                  imageId,
                  caption,
              )
            : null;
        const updated = await this.prisma.datasetImage.update({
            where: { id: imageId },
            // Ручная правка — подпись больше не «автоматическая»
            data: {
                caption: caption || null,
                captionMeta: captionMeta ? { ...captionMeta } : Prisma.DbNull,
            },
            include: datasetImageInclude,
        });
        return mapDatasetImage(updated);
    }

    /**
     * «Сохранить как подпись» из «Описать фото»: текст совпадает с результатом задачи описания
     * этой персоны для этого фото — пометка «автоматическая»; поправили или чужая задача — null
     */
    private async describedMeta(
        personaId: string,
        taskId: string,
        imageId: string,
        caption: string,
    ): Promise<DatasetImageCaptionMetaDto | null> {
        const task = await this.prisma.task.findFirst({
            where: { id: taskId, personaId, type: "DESCRIBE_DATASET_IMAGES" },
            select: { params: true, result: true },
        });
        const params = task?.params as {
            modelId?: unknown;
            mode?: unknown;
            config?: unknown;
        };
        const items = (task?.result as { items?: unknown } | null)?.items;
        if (!task || typeof params.modelId !== "string" || !items) return null;
        const same = Object.values(items as Record<string, unknown>).some(
            (item) => {
                const i = item as { imageId?: unknown; text?: unknown };
                return i.imageId === imageId && i.text === caption.trim();
            },
        );
        if (!same) return null;
        return {
            modelId: params.modelId,
            mode: params.mode === "prompt" ? "prompt" : "caption",
            taskId,
            at: new Date().toISOString(),
            config: parseConfig(params.config),
        };
    }

    /** Новый порядок: нужно прислать все фото набора, без лишних и пропусков */
    async reorderImages(
        actor: AdminActor,
        personaId: string,
        id: string,
        ids: string[],
    ): Promise<void> {
        await this.find(actor, personaId, id);
        const existing = await this.prisma.datasetImage.findMany({
            where: { datasetId: id },
            select: { id: true },
        });
        const known = new Set(existing.map((e) => e.id));
        if (ids.length !== known.size || ids.some((i) => !known.has(i))) {
            // Набор поменялся с момента чтения (кто-то добавил/удалил фото)
            throw new ConflictException("dataset.images.changed");
        }

        await this.prisma.$transaction(
            ids.map((imageId, position) =>
                this.prisma.datasetImage.update({
                    where: { id: imageId },
                    data: { position },
                }),
            ),
        );
    }

    async deleteImages(
        actor: AdminActor,
        personaId: string,
        id: string,
        ids: string[],
    ): Promise<void> {
        await this.find(actor, personaId, id);
        await this.assertNotGenerating(id);
        const { images, imageIds, count } = await this.collectImages({
            datasetId: id,
            id: { in: ids },
        });
        if (count !== ids.length) throw new NotFoundException();

        await this.prisma.$transaction([
            this.prisma.datasetImage.deleteMany({
                where: { datasetId: id, id: { in: ids } },
            }),
            this.prisma.image.deleteMany({ where: { id: { in: imageIds } } }),
        ]);

        await this.image.removeFiles(images);
    }

    /**
     * Перенос фото в другой набор этой же персоны.
     * Файлы не трогаем — меняется только набор; фото встают в конец целевого набора.
     */
    async moveImages(
        actor: AdminActor,
        personaId: string,
        id: string,
        { ids, toDatasetId }: MoveDatasetImagesDtoOutput,
    ): Promise<void> {
        await this.find(actor, personaId, id);
        if (toDatasetId === id) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { toDatasetId: ["form.dataset.sameDataset"] },
            });
        }
        // Набор назначения есть и он этой персоны, иначе 404
        await this.find(actor, personaId, toDatasetId);
        await this.assertNotGenerating(id);
        await this.assertNotGenerating(toDatasetId);
        await this.moveRows(id, ids, toDatasetId);
    }

    // ── Общая папка ───────────────────────────────────────────────────────────
    // Фото без персоны: одна папка на админа (SUPERADMIN — тоже своя). Перенос туда и обратно —
    // смена набора у записей, файлы не трогаем (как перенос между наборами)

    async getShared(actor: AdminActor): Promise<SharedPhotosDto> {
        const folder = await this.prisma.personaDataset.findFirst({
            where: { ownerId: actor.admin.id, kind: "SHARED" },
            select: { id: true },
        });
        if (!folder) return { images: [] };
        const images = await this.prisma.datasetImage.findMany({
            where: { datasetId: folder.id },
            include: datasetImageInclude,
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        });
        return { images: images.map(mapDatasetImage) };
    }

    /** Из набора персоны — в свою общую папку */
    async moveToShared(
        actor: AdminActor,
        personaId: string,
        id: string,
        ids: string[],
    ): Promise<void> {
        await this.find(actor, personaId, id);
        await this.assertNotGenerating(id);
        const folderId = await this.ensureShared(actor.admin.id);
        await this.moveRows(id, ids, folderId);
    }

    /** Из своей общей папки — в набор персоны (любой своей; SUPERADMIN — любой) */
    async moveFromShared(
        actor: AdminActor,
        { ids, personaId, toDatasetId }: MoveSharedPhotosDtoOutput,
    ): Promise<void> {
        await this.find(actor, personaId, toDatasetId);
        await this.assertNotGenerating(toDatasetId);
        const folderId = await this.sharedId(actor.admin.id);
        if (!folderId) throw new NotFoundException();
        await this.moveRows(folderId, ids, toDatasetId);
    }

    async deleteShared(actor: AdminActor, ids: string[]): Promise<void> {
        const folderId = await this.sharedId(actor.admin.id);
        if (!folderId) throw new NotFoundException();
        const { images, imageIds, count } = await this.collectImages({
            datasetId: folderId,
            id: { in: ids },
        });
        if (count !== ids.length) throw new NotFoundException();

        await this.prisma.$transaction([
            this.prisma.datasetImage.deleteMany({
                where: { datasetId: folderId, id: { in: ids } },
            }),
            this.prisma.image.deleteMany({ where: { id: { in: imageIds } } }),
        ]);

        await this.image.removeFiles(images);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /**
     * Фото из одного набора — в конец другого (порядок — как в исходном).
     * Все id должны быть в исходном наборе, иначе 404 и ничего не переносится
     */
    private async moveRows(
        fromId: string,
        ids: string[],
        toId: string,
    ): Promise<void> {
        await this.prisma.$transaction(async (tx) => {
            const found = await tx.datasetImage.count({
                where: { datasetId: fromId, id: { in: ids } },
            });
            if (found !== ids.length) throw new NotFoundException();

            const last = await tx.datasetImage.aggregate({
                where: { datasetId: toId },
                _max: { position: true },
            });
            const start = (last._max.position ?? -1) + 1;

            const ordered = await tx.datasetImage.findMany({
                where: { id: { in: ids } },
                select: { id: true },
                orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            });
            for (const [i, { id: imageId }] of ordered.entries()) {
                await tx.datasetImage.update({
                    where: { id: imageId },
                    data: { datasetId: toId, position: start + i },
                });
            }
        });
    }

    private async sharedId(ownerId: string): Promise<string | null> {
        const folder = await this.prisma.personaDataset.findFirst({
            where: { ownerId, kind: "SHARED" },
            select: { id: true },
        });
        return folder?.id ?? null;
    }

    /** Общая папка админа — создаётся при первом переносе в неё (одна: уникальный ownerId + kind) */
    private async ensureShared(ownerId: string): Promise<string> {
        const folder = await this.prisma.personaDataset.upsert({
            where: { ownerId_kind: { ownerId, kind: "SHARED" } },
            update: {},
            // Имя показывает фронт из переводов; в БД — для читаемости
            create: { ownerId, kind: "SHARED", name: "Shared" },
            select: { id: true },
        });
        return folder.id;
    }

    /** Пока в набор идёт генерация, набор и его фото не трогаем (409) */
    private async assertNotGenerating(datasetId: string): Promise<void> {
        if (await this.tasks.hasActiveForDataset(datasetId)) {
            throw new ConflictException("dataset.generating");
        }
        // Обучение LoRA ещё не забрало фото набора в AI-Toolkit
        if (await this.tasks.hasPendingTrainingForDataset(datasetId)) {
            throw new ConflictException("dataset.training");
        }
    }

    private async find(
        actor: AdminActor,
        personaId: string,
        id: string,
    ): Promise<DatasetWithCover> {
        const dataset = await this.prisma.personaDataset.findFirst({
            where: { id, persona: personaAccessWhere(actor, personaId) },
            include: datasetInclude,
        });
        if (!dataset) throw new NotFoundException();
        return dataset;
    }

    private async findImage(datasetId: string, imageId: string) {
        const image = await this.prisma.datasetImage.findFirst({
            where: { id: imageId, datasetId },
            select: { id: true },
        });
        if (!image) throw new NotFoundException();
        return image;
    }

    /** Файлы фото набора (оригиналы и копии) — до удаления записей */
    private async collectImages(where: Prisma.DatasetImageWhereInput) {
        const rows = await this.prisma.datasetImage.findMany({
            where,
            select: { originalId: true, trainId: true },
        });
        const imageIds = rows.flatMap((r) =>
            r.trainId ? [r.originalId, r.trainId] : [r.originalId],
        );
        const images = await this.prisma.image.findMany({
            where: { id: { in: imageIds } },
            select: { entityType: true, filename: true },
        });
        return { images, imageIds, count: rows.length };
    }
}
