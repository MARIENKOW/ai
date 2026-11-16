import { NotFoundException } from "@nestjs/common";
import { Prisma } from "@/generated/prisma";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { AdminActor } from "@/modules/auth/auth.type";

/**
 * Условие «персона доступна этому актору»: владелец видит только свои,
 * SUPERADMIN — все. Чужая персона для админа просто «не найдена» (404, не 403),
 * чтобы он ничего не знал о других админах.
 * Используется во всех модулях вокруг персоны (наборы, модели, генерации).
 */
export const personaAccessWhere = (
    actor: AdminActor,
    id?: string,
): Prisma.PersonaWhereInput => ({
    ...(id && { id }),
    ...(actor.role !== "SUPERADMIN" && { ownerId: actor.admin.id }),
});

/** Персона существует и доступна актору — иначе 404 (для вложенных ресурсов) */
export const assertPersonaAccess = async (
    prisma: PrismaService,
    actor: AdminActor,
    personaId: string,
): Promise<void> => {
    const persona = await prisma.persona.findFirst({
        where: personaAccessWhere(actor, personaId),
        select: { id: true },
    });
    if (!persona) throw new NotFoundException();
};
