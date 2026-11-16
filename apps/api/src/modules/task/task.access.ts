import { Prisma } from "@/generated/prisma";
import { AdminActor } from "@/modules/auth/auth.type";

/** Как у персон: админ видит только свои задачи (чужая — 404), SUPERADMIN — все */
export const taskAccessWhere = (
    actor: AdminActor,
    id?: string,
): Prisma.TaskWhereInput => ({
    ...(id && { id }),
    ...(actor.role !== "SUPERADMIN" && { ownerId: actor.admin.id }),
});
