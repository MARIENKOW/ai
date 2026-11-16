import { Prisma } from "@/generated/prisma";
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
