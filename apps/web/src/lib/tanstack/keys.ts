import type {
    AdminParams,
    BlogParams,
    ImageParams,
    InvitationParams,
    PersonaParams,
    TaskParams,
    UserParams,
    VideoParams,
} from "@/lib/tanstack/listDefaults";

export const blogKeys = {
    all: ["blogs"] as const,
    lists: () => [...blogKeys.all, "list"] as const,
    list: (params: BlogParams) =>
        [...blogKeys.lists(), params] as const,
};

export const invitationKeys = {
    all: ["admin-invitations"] as const,
    lists: () => [...invitationKeys.all, "list"] as const,
    list: (params: InvitationParams) =>
        [...invitationKeys.lists(), params] as const,
};

export const videoKeys = {
    all: ["videos"] as const,
    lists: () => [...videoKeys.all, "list"] as const,
    list: (params: VideoParams) =>
        [...videoKeys.lists(), params] as const,
};

export const imageKeys = {
    all: ["images"] as const,
    lists: () => [...imageKeys.all, "list"] as const,
    list: (params: ImageParams) => [...imageKeys.lists(), params] as const,
};

export const adminKeys = {
    all: ["admins"] as const,
    lists: () => [...adminKeys.all, "list"] as const,
    list: (params: AdminParams) => [...adminKeys.lists(), params] as const,
};

export const adminSessionKeys = {
    all: (adminId: string) => ["admin-sessions", adminId] as const,
};

export const userKeys = {
    all: ["users"] as const,
    lists: () => [...userKeys.all, "list"] as const,
    list: (params: UserParams) => [...userKeys.lists(), params] as const,
};

export const userSessionKeys = {
    all: (userId: string) => ["user-sessions", userId] as const,
};

export const aiModelKeys = {
    all: ["ai-models"] as const,
    /** Весь реестр — страница «Базовые модели» (SUPERADMIN) */
    registry: () => [...aiModelKeys.all, "registry"] as const,
    /** Состояние ComfyUI (SUPERADMIN) */
    engine: () => [...aiModelKeys.all, "engine"] as const,
    /** Доступные для выбора, опционально по умению */
    available: (capability?: string) =>
        [...aiModelKeys.all, "available", capability ?? "all"] as const,
};

export const personaKeys = {
    all: ["personas"] as const,
    lists: () => [...personaKeys.all, "list"] as const,
    list: (params: PersonaParams) => [...personaKeys.lists(), params] as const,
    detail: (id: string) => [...personaKeys.all, "detail", id] as const,
};

export const datasetKeys = {
    all: (personaId: string) => ["datasets", personaId] as const,
    list: (personaId: string) =>
        [...datasetKeys.all(personaId), "list"] as const,
    detail: (personaId: string, id: string) =>
        [...datasetKeys.all(personaId), "detail", id] as const,
};

export const personaModelKeys = {
    all: (personaId: string) => ["persona-models", personaId] as const,
};

export const taskKeys = {
    all: ["tasks"] as const,
    lists: () => [...taskKeys.all, "list"] as const,
    list: (params: TaskParams) => [...taskKeys.lists(), params] as const,
    detail: (id: string) => [...taskKeys.all, "detail", id] as const,
    activeCount: () => [...taskKeys.all, "active-count"] as const,
};
