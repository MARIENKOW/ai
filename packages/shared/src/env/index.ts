import { z } from "zod";
import { Email, Password } from "../form/fields";

const boolStr = z.enum(["true", "false"]).transform((v) => v === "true");
/**
 * Адрес на этой же машине (127.0.0.1 / localhost) из контейнера Docker: там это сам контейнер —
 * подменяем на имя хоста (DOCKER_HOST_ALIAS, его задаёт docker-compose.yml). Другие адреса — как есть
 */
const onHost = (url: string, alias: string): string => {
    if (!alias) return url;
    const u = new URL(url);
    if (!["127.0.0.1", "localhost", "[::1]"].includes(u.hostname)) return url;
    u.hostname = alias;
    return u.toString().replace(/\/$/, "");
};

const csvString = z.string().transform((v) =>
    v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
);

/** Только серверные — НИКОГДА не импортировать в клиентские компоненты */
export const serverEnvSchema = z
    .object({
        NODE_ENV: z.enum(["development", "production", "test"]),

        // Database
        DB_HOST: z.string().min(1),
        DB_USER: z.string().min(1),
        DB_DATABASE: z.string().min(1),
        DB_PASSWORD: z.string().default(""),
        DB_PORT: z.coerce.number().int().positive(),
        DB_CONNECT_TIMEOUT: z.coerce.number().int().positive(),
        DB_PROVIDER: z
            .enum(["postgresql", "mysql", "sqlite"])
            .default("postgresql"),

        // Redis (BullMQ)
        REDIS_HOST: z.string().min(1),
        REDIS_PORT: z.coerce.number().int().positive().default(6379),
        REDIS_PASSWORD: z.string().min(16),

        // Движок генерации ComfyUI — один адрес и для pnpm dev, и для Docker
        // (127.0.0.1 в Docker сам становится адресом хоста — DOCKER_HOST_ALIAS)
        COMFYUI_URL: z.string().url().default("http://127.0.0.1:8188"),

        // Обучение LoRA — AI-Toolkit (Ostris), его HTTP API; адрес — как у ComfyUI.
        // Токен — если у AI-Toolkit задан AI_TOOLKIT_AUTH
        AITOOLKIT_URL: z.string().url().default("http://127.0.0.1:8675"),
        AITOOLKIT_TOKEN: z.string().default(""),
        /**
         * Папка моделей AI-Toolkit на его машине (например C:/Users/Shadow/ai-toolkit/models).
         * Задана — обучение берёт базовую модель оттуда (AiToolkitRecipe.local), не качая с HF
         */
        AITOOLKIT_MODELS_DIR: z.string().default(""),

        // SMTP
        SMTP_HOST: z.string().min(1),
        SMTP_PORT: z.coerce.number().int().positive(),
        SMTP_USER: z.string().email(),
        SMTP_PASSWORD: z.string().min(1),

        // JWT
        JWT_ACCESS_SECRET: z.string().min(16),
        JWT_REFRESH_SECRET: z.string().min(16),
        JWT_SECRET: z.string().min(16),

        // Telegram
        TELEGRAM_BOT_TOKEN: z
            .string()
            .regex(/^\d+:[A-Za-z0-9_-]+$/, "Невалидный BOT_TOKEN"),
        TELEGRAM_CHAT_ID: z.string().min(1),

        // Google OAuth
        GOOGLE_CLIENT_ID: z.string().min(1),
        GOOGLE_CLIENT_SECRET: z.string().min(1),

        FILE_SECRET: z.string().min(1),

        SUPERADMIN_EMAIL: Email.or(z.literal("")),
        SUPERADMIN_PASSWORD: Password.or(z.literal("")),

        // Misc
        HTTPS: boolStr.default(false),
        ALLOWED_ORIGIN: csvString,
        SERVER_PORT: z.coerce.number().int().positive(),
        /**
         * Роль процесса: all — API и исполнитель задач (по умолчанию, dev),
         * api — только HTTP, worker — только задачи (отдельный контейнер)
         */
        APP_ROLE: z.enum(["all", "api", "worker"]).default("all"),
        API_ORIGIN_SERVER: z.string(),
        /** Имя хоста из контейнера (host.docker.internal) — задаёт docker-compose.yml; вне Docker пусто */
        DOCKER_HOST_ALIAS: z.string().default(""),
    })
    .transform((data) => ({
        ...data,
        COMFYUI_URL: onHost(data.COMFYUI_URL, data.DOCKER_HOST_ALIAS),
        AITOOLKIT_URL: onHost(data.AITOOLKIT_URL, data.DOCKER_HOST_ALIAS),
        DB_URL: `${data.DB_PROVIDER}://${data.DB_USER}:${data.DB_PASSWORD}@${data.DB_HOST}:${data.DB_PORT}/${data.DB_DATABASE}`,
    }));

/** Только NEXT_PUBLIC_ — безопасно импортировать где угодно, в том числе на клиенте */
export const clientEnvSchema = z.object({
    NEXT_PUBLIC_API_GLOBAL_PREFIX: z.string(),
    NEXT_PUBLIC_API_ORIGIN_CLIENT: z.string(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;
