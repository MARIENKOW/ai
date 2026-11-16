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
import { DATASET_UPLOAD_FIELD } from "@/modules/persona/dataset/dataset.config";
import { addDatasetImages } from "@/modules/persona/dataset/dataset.storage";
import { AiModelsService } from "@/modules/ai-models/ai-models.service";
import { getModel } from "@/modules/ai-models/registry";
import { TaskService } from "@/modules/task/task.service";
import {
    datasetImageInclude,
    datasetInclude,
    DatasetWithCover,
    mapDataset,
    mapDatasetDetails,
    mapDatasetImage,
} from "@/modules/persona/dataset/dataset.mapper";
import {
    DatasetImageDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
    TaskDto,
} from "@myorg/shared/dto";
import {
    CreatePersonaDatasetDtoOutput,
    DATASET_MAX_IMAGES,
    GenerateDatasetImagesDtoOutput,
    MoveDatasetImagesDtoOutput,
    UpdateDatasetImageDtoOutput,
    UpdatePersonaDatasetDtoOutput,
} from "@myorg/shared/form";

@Injectable()
export class DatasetService {
    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private aiModels: AiModelsService,
        private tasks: TaskService,
    ) {}

    // ── Наборы ────────────────────────────────────────────────────────────────

    async getAll(
        actor: AdminActor,
        personaId: string,
    ): Promise<PersonaDatasetDto[]> {
        await assertPersonaAccess(this.prisma, actor, personaId);
        await this.ensureReserve(personaId);
        const datasets = await this.prisma.personaDataset.findMany({
            where: { personaId },
            include: datasetInclude,
            // REGULAR раньше RESERVE (порядок enum) — «Запас» всегда последним
            orderBy: [{ kind: "asc" }, { createdAt: "asc" }],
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
        this.assertNotReserve(await this.find(actor, personaId, id));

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
        this.assertNotReserve(await this.find(actor, personaId, id));
        await this.assertNotGenerating(id);
        const { images, imageIds } = await this.collectImages({
            datasetId: id,
        });

        await this.prisma.$transaction([
            // DatasetImage держит оригинал с onDelete: Restrict — удаляем его первым
            this.prisma.datasetImage.deleteMany({ where: { datasetId: id } }),
            this.prisma.personaModel.updateMany({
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
        const source = await this.find(actor, personaId, id);
        const targetId = body.datasetId ?? id;
        const target =
            targetId === id
                ? source
                : await this.find(actor, personaId, targetId);
        if (target._count.images + body.count > DATASET_MAX_IMAGES) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { count: ["form.dataset.full"] },
            });
        }

        const modelId = await this.pickGenerationModel(body.modelId);
        if (!modelId) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { modelId: ["form.generate.noModel"] },
            });
        }

        // ComfyUI закрыт — TaskService.create скажет сразу (assertCanStart обработчика)
        return this.tasks.create(
            actor,
            "GENERATE_DATASET_IMAGES",
            { ...body, datasetId: targetId, modelId },
            personaId,
        );
    }

    /** Выбранная модель, иначе «по умолчанию», иначе первая подходящая; только подключённые к ComfyUI */
    private async pickGenerationModel(
        requested?: string,
    ): Promise<string | null> {
        const usable = async (modelId?: string | null) =>
            !!modelId &&
            !!getModel(modelId)?.workflow &&
            (await this.aiModels.isAvailable(modelId, ["TEXT_TO_IMAGE"]));

        if (requested) return (await usable(requested)) ? requested : null;
        const preferred = await this.aiModels.defaultFor("TEXT_TO_IMAGE");
        if (await usable(preferred)) return preferred;
        const { models } = await this.aiModels.getAvailable("TEXT_TO_IMAGE");
        return models.find((m) => getModel(m.id)?.workflow)?.id ?? null;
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
        const dataset = await this.find(actor, personaId, id);
        if (dataset._count.images + files.length > DATASET_MAX_IMAGES) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { [DATASET_UPLOAD_FIELD]: ["form.dataset.full"] },
            });
        }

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
        { caption }: UpdateDatasetImageDtoOutput,
    ): Promise<DatasetImageDto> {
        await this.find(actor, personaId, id);
        await this.findImage(id, imageId);
        const updated = await this.prisma.datasetImage.update({
            where: { id: imageId },
            data: { caption: caption || null },
            include: datasetImageInclude,
        });
        return mapDatasetImage(updated);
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
     * Перенос фото в другой набор этой же персоны (в том числе в «Запас» и обратно).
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
        const target = await this.find(actor, personaId, toDatasetId);
        await this.assertNotGenerating(id);
        await this.assertNotGenerating(toDatasetId);
        if (target._count.images + ids.length > DATASET_MAX_IMAGES) {
            throw new ValidationException<Record<string, unknown>>({
                fields: { toDatasetId: ["form.dataset.full"] },
            });
        }

        await this.prisma.$transaction(async (tx) => {
            const found = await tx.datasetImage.count({
                where: { datasetId: id, id: { in: ids } },
            });
            if (found !== ids.length) throw new NotFoundException();

            const last = await tx.datasetImage.aggregate({
                where: { datasetId: toDatasetId },
                _max: { position: true },
            });
            const start = (last._max.position ?? -1) + 1;

            // Порядок переноса — как в исходном наборе
            const ordered = await tx.datasetImage.findMany({
                where: { id: { in: ids } },
                select: { id: true },
                orderBy: [{ position: "asc" }, { createdAt: "asc" }],
            });
            for (const [i, { id: imageId }] of ordered.entries()) {
                await tx.datasetImage.update({
                    where: { id: imageId },
                    data: { datasetId: toDatasetId, position: start + i },
                });
            }
        });
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /** «Запас» персоны — создаётся при первом обращении к наборам */
    private async ensureReserve(personaId: string): Promise<void> {
        const reserve = await this.prisma.personaDataset.findFirst({
            where: { personaId, kind: "RESERVE" },
            select: { id: true },
        });
        if (reserve) return;
        await this.prisma.personaDataset.create({
            // Имя показывает фронт из переводов; в БД — для читаемости
            data: { personaId, kind: "RESERVE", name: "Reserve" },
        });
    }

    /** Пока в набор идёт генерация, набор и его фото не трогаем (409) */
    private async assertNotGenerating(datasetId: string): Promise<void> {
        if (await this.tasks.hasActiveForDataset(datasetId)) {
            throw new ConflictException("dataset.generating");
        }
    }

    private assertNotReserve(dataset: { kind: string }): void {
        if (dataset.kind === "RESERVE") {
            throw new ValidationException<Record<string, unknown>>({
                fields: { name: ["form.dataset.reserveLocked"] },
            });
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
