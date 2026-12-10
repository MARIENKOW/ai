import {
    ConflictException,
    HttpException,
    Injectable,
    Logger,
    NotFoundException,
} from "@nestjs/common";
import * as fs from "fs/promises";
import * as path from "path";
import { FileEntityType, Prisma } from "@/generated/prisma";
import { resolveFolder } from "@/infrastructure/file/file.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { ValidationException } from "@/common/exception/validation.exception";
import { AdminActor, isSuperAdmin } from "@/modules/auth/auth.type";
import { personaAccessWhere } from "@/modules/persona/persona.access";
import { TaskService } from "@/modules/task/task.service";
import {
    PERSONA_AVATAR_PROCESSING,
    PERSONA_SORT_FIELDS,
} from "@/modules/persona/persona.config";
import {
    mapPersona,
    personaInclude,
    PersonaWithData,
} from "@/modules/persona/persona.mapper";
import { ImageDto, PagedResult, PersonaDto } from "@myorg/shared/dto";
import {
    AvatarAdminInput,
    CreatePersonaDtoOutput,
    UpdatePersonaAppearanceDtoOutput,
    UpdatePersonaDtoOutput,
} from "@myorg/shared/form";

type SortField = (typeof PERSONA_SORT_FIELDS)[number];

export interface PersonaListQuery {
    page: number;
    limit: number;
    order: string;
    sortBy: string;
    query: string;
    /** Только для SUPERADMIN: персоны конкретного админа */
    ownerId?: string;
}

import { LoraService } from "@/modules/persona/lora/lora.service";
@Injectable()
export class PersonaService {
    private readonly logger = new Logger(PersonaService.name);

    constructor(
        private prisma: PrismaService,
        private image: ImageService,
        private tasks: TaskService,
        private loras: LoraService,
    ) {}

    // ── Read ──────────────────────────────────────────────────────────────────

    async getAll(
        actor: AdminActor,
        { page, limit, order, sortBy, query, ownerId }: PersonaListQuery,
    ): Promise<PagedResult<PersonaDto>> {
        const q = query.trim();
        const field: SortField = PERSONA_SORT_FIELDS.includes(
            sortBy as SortField,
        )
            ? (sortBy as SortField)
            : "createdAt";

        const where: Prisma.PersonaWhereInput = {
            ...personaAccessWhere(actor),
            ...(isSuperAdmin(actor) && ownerId && { ownerId }),
            ...(q && {
                OR: [
                    { name: { contains: q, mode: "insensitive" } },
                    { note: { contains: q, mode: "insensitive" } },
                ],
            }),
        };

        const [personas, total] = await Promise.all([
            this.prisma.persona.findMany({
                where,
                include: personaInclude,
                orderBy: { [field]: order === "asc" ? "asc" : "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.persona.count({ where }),
        ]);

        return {
            data: personas.map((p) => this.map(actor, p)),
            meta: { page, limit, total, pageCount: Math.ceil(total / limit) },
        };
    }

    async get(actor: AdminActor, id: string): Promise<PersonaDto> {
        return this.map(actor, await this.find(actor, id));
    }

    // ── Write ─────────────────────────────────────────────────────────────────

    async create(
        actor: AdminActor,
        { name, note }: CreatePersonaDtoOutput,
    ): Promise<PersonaDto> {
        const persona = await this.prisma.persona.create({
            data: { name, note: note || null, ownerId: actor.admin.id },
            include: personaInclude,
        });
        return this.map(actor, persona);
    }

    async update(
        actor: AdminActor,
        id: string,
        { name, note, updatedAt }: UpdatePersonaDtoOutput,
    ): Promise<PersonaDto> {
        await this.find(actor, id);

        // Защита от одновременной правки (владелец и SUPERADMIN):
        // обновляем только если запись не менялась с момента чтения
        const { count } = await this.prisma.persona.updateMany({
            where: { id, updatedAt: new Date(updatedAt) },
            data: {
                ...(name !== undefined && { name }),
                ...(note !== undefined && { note: note || null }),
            },
        });
        if (count === 0) throw new ConflictException("persona.conflict");

        return this.get(actor, id);
    }

    /** Пока по персоне идут задачи (генерация, обучение…), удалять нельзя — 409 */
    async delete(actor: AdminActor, id: string): Promise<void> {
        await this.find(actor, id);
        if (await this.tasks.hasActiveForPersona(id)) {
            throw new ConflictException("persona.activeTasks");
        }
        // LoRA: не учатся, и AI-Toolkit на связи — иначе файлы LoRA остались бы без хозяина
        await this.loras.assertCanRemove({ personaId: id });
        await this.deletePersonas([id], true);
    }

    /**
     * Все персоны админа — при удалении его аккаунта (вызывает только SUPERADMIN-код).
     * Без этого relationMode="prisma" удалил бы строки каскадом, а файлы остались бы на диске.
     */
    async deleteAllOfOwner(ownerId: string): Promise<void> {
        // Сначала останавливаем его задачи — иначе они писали бы в удалённые персоны
        await this.tasks.cancelAllOfOwner(ownerId);
        const personas = await this.prisma.persona.findMany({
            where: { ownerId },
            select: { id: true },
        });
        await this.deletePersonas(
            personas.map((p) => p.id),
            false,
        );
        await this.deleteSharedOf(ownerId);
    }

    /** Общая папка админа (фото без персоны) — записи, потом файлы */
    private async deleteSharedOf(ownerId: string): Promise<void> {
        const bySharedFolder = {
            dataset: { ownerId, kind: "SHARED" as const },
        };
        const rows = await this.prisma.datasetImage.findMany({
            where: bySharedFolder,
            select: { originalId: true, trainId: true },
        });
        const imageIds = rows.flatMap((r) =>
            r.trainId ? [r.originalId, r.trainId] : [r.originalId],
        );
        const images = await this.prisma.image.findMany({
            where: { id: { in: imageIds } },
            select: { entityType: true, filename: true },
        });

        await this.prisma.$transaction([
            // DatasetImage держит оригинал с onDelete: Restrict — удаляем его первым
            this.prisma.datasetImage.deleteMany({ where: bySharedFolder }),
            this.prisma.personaDataset.deleteMany({
                where: { ownerId, kind: "SHARED" },
            }),
            this.prisma.image.deleteMany({ where: { id: { in: imageIds } } }),
        ]);

        await this.image.removeFiles(images);
    }

    // ── Avatar ────────────────────────────────────────────────────────────────

    /** Тот же порядок, что у аватара админа: загрузка → привязка (откат) → удаление старого */
    async changeAvatar(
        actor: AdminActor,
        id: string,
        file: Express.Multer.File,
    ): Promise<ImageDto> {
        const persona = await this.find(actor, id);

        const newImage = await this.uploadAvatar(file);

        // Привязываем, только если обложка не сменилась с момента чтения: иначе при двух
        // почти одновременных сменах один новый файл остался бы без ссылки
        let count: number;
        try {
            ({ count } = await this.prisma.persona.updateMany({
                where: { id, avatarId: persona.avatarId },
                data: { avatarId: newImage.id },
            }));
        } catch (error) {
            await this.image.delete(newImage.id);
            throw error;
        }
        if (count === 0) {
            await this.image.delete(newImage.id);
            throw new ConflictException("persona.avatarConflict");
        }

        if (persona.avatarId) {
            await this.image
                .delete(persona.avatarId)
                .catch((e) =>
                    this.logger.warn(
                        `Failed to delete old persona avatar: ${persona.avatarId}`,
                        e,
                    ),
                );
        }

        return newImage;
    }

    /** Паспорт внешности; пустой (ни одного поля) хранится как null */
    async updateAppearance(
        actor: AdminActor,
        id: string,
        { appearance, updatedAt }: UpdatePersonaAppearanceDtoOutput,
    ): Promise<PersonaDto> {
        await this.find(actor, id);
        const filled = Object.values(appearance).some(
            (v) => v !== undefined && v !== "" && v !== false,
        );
        const { count } = await this.prisma.persona.updateMany({
            where: { id, updatedAt: new Date(updatedAt) },
            data: { appearance: filled ? appearance : Prisma.DbNull },
        });
        if (count === 0) throw new ConflictException("persona.conflict");
        return this.get(actor, id);
    }

    /**
     * Обложка из фото набора этой персоны: берём оригинал с диска и делаем из него
     * обычный аватар (webp 512, поворот по EXIF) — дальше как при загрузке файла.
     */
    async avatarFromDataset(
        actor: AdminActor,
        id: string,
        datasetImageId: string,
    ): Promise<ImageDto> {
        await this.find(actor, id);
        const source = await this.prisma.datasetImage.findFirst({
            where: { id: datasetImageId, dataset: { personaId: id } },
            include: { original: true },
        });
        if (!source) throw new NotFoundException();

        const { original } = source;
        const buffer = await fs.readFile(
            path.join(resolveFolder(original.entityType), original.filename),
        );
        const file = {
            buffer,
            mimetype: original.mimeType,
            originalname: original.filename,
            size: buffer.length,
        } as Express.Multer.File;
        return this.changeAvatar(actor, id, file);
    }

    async deleteAvatar(actor: AdminActor, id: string): Promise<void> {
        const persona = await this.find(actor, id);
        if (!persona.avatarId) throw new NotFoundException();
        // avatarId обнуляется сам (onDelete: SetNull)
        await this.image.delete(persona.avatarId);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    /**
     * Удаляет персоны со всем содержимым и файлами.
     * relationMode="prisma" чистит только строки, файлы — наша забота:
     * сначала собираем картинки, потом одной транзакцией удаляем строки,
     * потом файлы (ошибка с файлом только логируется — записи уже удалены).
     */
    /** strict — AI-Toolkit не отвечает → ошибка (при удалении аккаунта — только лог) */
    private async deletePersonas(
        ids: string[],
        strict: boolean,
    ): Promise<void> {
        if (ids.length === 0) return;
        const byPersona = { personaId: { in: ids } };

        // LoRA: файлы в AI-Toolkit, тестовые фото, записи
        await this.loras.remove(byPersona, strict);

        const [personas, datasetImages] = await Promise.all([
            this.prisma.persona.findMany({
                where: { id: { in: ids } },
                select: { avatarId: true },
            }),
            this.prisma.datasetImage.findMany({
                where: { dataset: byPersona },
                select: { originalId: true, trainId: true },
            }),
        ]);
        const imageIds = [
            ...personas.flatMap((p) => (p.avatarId ? [p.avatarId] : [])),
            ...datasetImages.flatMap((d) =>
                d.trainId ? [d.originalId, d.trainId] : [d.originalId],
            ),
        ];
        const images = await this.prisma.image.findMany({
            where: { id: { in: imageIds } },
            select: { entityType: true, filename: true },
        });

        await this.prisma.$transaction([
            // DatasetImage держит оригинал с onDelete: Restrict — удаляем его первым
            this.prisma.datasetImage.deleteMany({
                where: { dataset: byPersona },
            }),
            this.prisma.personaDataset.deleteMany({ where: byPersona }),
            this.prisma.persona.deleteMany({ where: { id: { in: ids } } }),
            this.prisma.image.deleteMany({ where: { id: { in: imageIds } } }),
        ]);

        await this.image.removeFiles(images);
    }

    private async find(
        actor: AdminActor,
        id: string,
    ): Promise<PersonaWithData> {
        const persona = await this.prisma.persona.findFirst({
            where: personaAccessWhere(actor, id),
            include: personaInclude,
        });
        if (!persona) throw new NotFoundException();
        return persona;
    }

    private map(actor: AdminActor, persona: PersonaWithData): PersonaDto {
        return mapPersona(persona, isSuperAdmin(actor));
    }

    private async uploadAvatar(file: Express.Multer.File): Promise<ImageDto> {
        try {
            return await this.image.upload(
                file,
                FileEntityType.PERSONA_AVATAR,
                PERSONA_AVATAR_PROCESSING,
            );
        } catch (err) {
            if (err instanceof HttpException) throw err;
            // Формат прошёл проверку (ico, jxl…), но sharp не умеет его перекодировать
            if (
                err instanceof Error &&
                /unsupported image format|input buffer/i.test(err.message)
            ) {
                throw new ValidationException<AvatarAdminInput>({
                    fields: { image: ["form.file.unsupportedType"] },
                });
            }
            throw err;
        }
    }
}
