// packages/shared/src/routing/routes.ts
export const ENDPOINT = {
    path: "",
    auth: {
        path: "auth",
        user: {
            path: "user",
            session: {
                path: "session",
            },
            login: {
                path: "login",
            },
            google: {
                path: "google",
            },
            forgotPassword: {
                path: "forgot-password",
            },
            refresh: {
                path: "refresh",
            },
            activate: {
                send: {
                    path: "send",
                },
                path: "activate",
            },
            changePassword: {
                path: "change-password",
            },
            register: {
                path: "register",
            },
            logout: {
                path: "logout",
            },
        },
        admin: {
            path: "admin",
            session: {
                path: "session",
            },
            login: {
                path: "login",
            },
            google: {
                path: "google",
            },
            forgotPassword: {
                path: "forgot-password",
            },
            refresh: {
                path: "refresh",
            },
            changePassword: {
                path: "change-password",
            },
            logout: {
                path: "logout",
            },
        },
    },
    user: {
        path: "user",
        me: {
            path: "me",
        },
        avatar: {
            path: "avatar",
        },
        theme: {
            path: "theme",
        },
        locale: {
            path: "locale",
        },
        changePassword: {
            path: "change-password",
            status: { path: "status" },
            confirm: { path: "confirm" },
            resend: { path: "resend" },
            init: { path: "init" },
            initWithoutPassword: { path: "initWithoutPassword" },
            cancel: {
                path: "cancel",
            },
        },
    },
    admin: {
        path: "admin",
        avatar: {
            path: "avatar",
        },
        me: {
            path: "me",
        },
        theme: {
            path: "theme",
        },
        locale: {
            path: "locale",
        },
        changePassword: {
            path: "change-password",
            status: { path: "status" },
            confirm: { path: "confirm" },
            resend: { path: "resend" },
            init: { path: "init" },
            initWithoutPassword: { path: "initWithoutPassword" },
            cancel: {
                path: "cancel",
            },
        },
        admins: {
            path: "admins",
            block: { path: "block" },
            unblock: { path: "unblock" },
            note: { path: "note" },
            sessions: { path: "sessions" },
        },
        users: {
            path: "users",
            block: { path: "block" },
            activate: { path: "activate" },
            note: { path: "note" },
            sessions: { path: "sessions" },
        },
        invitation: {
            path: "invitation",
            accept: { path: "accept" },
            revoke: { path: "revoke" },
            unrevoke: { path: "unrevoke" },
            resend: { path: "resend" },
            note: { path: "note" },
        },
    },
    blog: {
        path: "blog",
        video: {
            path: "video",
            upload: { path: "upload" },
        },
        image: {
            path: "image",
            upload: { path: "upload" },
        },
    },
    tasks: {
        path: "tasks",
        activeCount: { path: "active-count" },
        events: { path: "events" },
        cancel: { path: "cancel" },
        retry: { path: "retry" },
        demo: { path: "demo" },
        skip: { path: "skip" },
        check: { path: "check" },
        probe: { path: "probe" },
        resume: { path: "resume" },
        workers: { path: "workers" },
    },
    aiModels: {
        path: "ai-models",
        all: { path: "all" },
        enabled: { path: "enabled" },
        defaults: { path: "defaults" },
        engine: { path: "engine" },
        /** Состояние программы обучения LoRA (AI-Toolkit) */
        trainer: { path: "trainer" },
        /** :id/params — «по умолчанию» и замки (SUPERADMIN) */
        params: { path: "params" },
        /** :id/mine — личные значения настроек модели */
        mine: { path: "mine" },
        /** :id/loras — загруженные LoRA семейства модели (добавляет SUPERADMIN) */
        loras: { path: "loras" },
        /** :id/lora-files — файлы в папках LoRA ComfyUI (для выбора при добавлении) */
        loraFiles: { path: "lora-files" },
        /** :id/versions — версии весов моделей со слотами, хранятся в базе (SUPERADMIN) */
        versions: { path: "versions" },
        /** :id/version-files?slot= — файлы папки ComfyUI для слота-загрузчика */
        versionFiles: { path: "version-files" },
        /** :id/versions/:versionId/main — сделать версию основной */
        versionMain: { path: "main" },
    },
    /** «Общая папка» админа: фото без персоны; …/move — в набор персоны */
    sharedPhotos: {
        path: "shared-photos",
        move: { path: "move" },
    },
    personas: {
        path: "personas",
        avatar: {
            path: "avatar",
            fromDataset: { path: "from-dataset" },
        },
        appearance: { path: "appearance" },
        datasets: {
            path: "datasets",
            generate: { path: "generate" },
            describe: { path: "describe" },
            augment: { path: "augment" },
            images: {
                path: "images",
                order: { path: "order" },
                move: { path: "move" },
                /** …/images/to-shared — в общую папку админа */
                toShared: { path: "to-shared" },
            },
        },
        /** …/loras — LoRA персоны (создать = сразу обучать) */
        loras: { path: "loras" },
        /** …/loras/:id/stop — остановить обучение */
        loraStop: { path: "stop" },
        /** …/loras/options?modelId=&capability= — LoRA для выбора в генерации */
        loraOptions: { path: "options" },
    },
    resetPasswordToken: {
        path: "reset-password-token",
        user: {
            check: { path: "check" },
            path: "user",
        },
        admin: {
            check: { path: "check" },
            path: "admin",
        },
    },
} as const;

type EdpointConfigType = typeof ENDPOINT;

type WithStringPath<T> = {
    [K in keyof T]: T[K] extends { path: any }
        ? { path: string } & WithStringPath<Omit<T[K], "path">>
        : T[K];
};

export function buildFullPaths<T extends Record<string, any>>(
    obj: T,
    result: any = {},
    parentPath: string = "",
): WithStringPath<T> {
    const currentPath =
        parentPath === "/"
            ? `${parentPath}${obj.path}`
            : `${parentPath}/${obj.path}`;
    result.path = currentPath;
    for (const key in obj) {
        const value = obj[key];

        if (typeof value === "object") {
            buildFullPaths(obj[key], (result[key] = {}), currentPath);
        }
    }

    return result;
}

export const FULL_PATH_ENDPOINT = buildFullPaths<EdpointConfigType>(ENDPOINT);

ENDPOINT.auth.user.login.path;
FULL_PATH_ENDPOINT.auth.user.login.path;
