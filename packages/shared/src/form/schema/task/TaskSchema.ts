import z from "zod";

/** Параметры тестовой задачи «Демо» */
export const DemoTaskParamsSchema = z.object({
    /** Длительность, секунд */
    durationSec: z.coerce.number().int().min(3).max(300).default(20),
    /** Упасть с ошибкой на середине — проверить статус «ошибка» */
    fail: z.boolean().default(false),
});

export type DemoTaskParamsInput = z.input<typeof DemoTaskParamsSchema>;
export type DemoTaskParams = z.infer<typeof DemoTaskParamsSchema>;
