/**
 * Импорт LoRA, обученной в AI-Toolkit вручную (не через сайт), как «обученной на сайте»:
 * запись LoRA персоны (готова), чекпоинты из папки результатов AI-Toolkit и тестовые фото
 * (копии к нам — сетка «шаг × промпт»). Задачи AI-Toolkit у неё нет (jobId = null): удаление
 * LoRA на сайте папку обучения на машине не трогает.
 *
 * Запуск (на машине с сайтом, AI-Toolkit должен отвечать — тестовые фото качаются с него):
 *   pnpm --dir apps/api exec tsx scripts/import-trained-lora.ts scripts/data/<файл>.json
 * Повторный запуск с тем же jobName ничего не создаёт — только докачивает недостающее.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Prisma } from "@/generated/prisma";
import { AiToolkitService } from "@/infrastructure/ai-toolkit/ai-toolkit.service";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { getModel } from "@/modules/ai-models/registry";
import { importLoraFiles } from "@/modules/task/handlers/lora-sync";

interface Manifest {
    /** Персона; не указана — единственная на сайте */
    personaId?: string;
    name: string;
    note?: string;
    baseModelId: string;
    triggerWord: string;
    /** Имя обучения = папка в output AI-Toolkit и префикс файлов */
    jobName: string;
    totalSteps: number;
    strength?: number;
    /** Шаг выбранного чекпоинта; нет — последний */
    selectedStep?: number | null;
    datasetName: string;
    imageCount: number;
    config: Record<string, unknown>;
    samplePrompts: string[];
    /** Файлы папки результатов (полные пути на машине с AI-Toolkit) и их размеры */
    files: { path: string; size?: number | null }[];
    /** Тестовые фото (полные пути на машине с AI-Toolkit) */
    samples: string[];
    /**
     * Чекпоинты не из папки обучения (итоговый файл перенесли в папку LoRA ComfyUI):
     * file — имя, как его видит ComfyUI
     */
    extraCheckpoints?: { step: number; file: string; size?: number | null }[];
    finishedAt?: string;
}

async function main() {
    const file = process.argv[2];
    if (!file) throw new Error("Укажите файл: scripts/data/<имя>.json");
    const m = JSON.parse(readFileSync(resolve(file), "utf8")) as Manifest;
    if (!getModel(m.baseModelId)) {
        throw new Error(`Нет модели ${m.baseModelId} в реестре`);
    }

    const prisma = new PrismaService();
    await prisma.$connect();
    const deps = {
        prisma,
        image: new ImageService(prisma),
        aiToolkit: new AiToolkitService(),
    };
    try {
        let personaId = m.personaId;
        if (!personaId) {
            const personas = await prisma.persona.findMany({
                select: { id: true, name: true },
            });
            if (personas.length !== 1) {
                throw new Error(
                    `Персон ${personas.length} — укажите personaId в файле: ${personas
                        .map((p) => `${p.name} (${p.id})`)
                        .join(", ")}`,
                );
            }
            personaId = personas[0].id;
            console.log(`Персона: ${personas[0].name}`);
        }

        const existing = await prisma.lora.findUnique({
            where: { jobName: m.jobName },
            select: { id: true },
        });
        const lora =
            existing ??
            (await prisma.lora.create({
                data: {
                    name: m.name,
                    note: m.note || null,
                    status: "READY",
                    personaId,
                    baseModelId: m.baseModelId,
                    triggerWord: m.triggerWord,
                    datasetName: m.datasetName,
                    images: [],
                    imageCount: m.imageCount,
                    config: m.config as Prisma.InputJsonObject,
                    samplePrompts: m.samplePrompts,
                    jobName: m.jobName,
                    totalSteps: m.totalSteps,
                    lastStep: m.totalSteps,
                    strength: m.strength ?? 1,
                    selectedStep: m.selectedStep ?? null,
                    finishedAt: m.finishedAt
                        ? new Date(m.finishedAt)
                        : new Date(),
                },
                select: { id: true },
            }));
        console.log(
            existing
                ? `LoRA «${m.name}» уже есть — докачиваю недостающее`
                : `Создана LoRA «${m.name}»`,
        );

        await importLoraFiles(deps, lora.id, m.files, m.samples);
        if (m.extraCheckpoints?.length) {
            await prisma.loraCheckpoint.createMany({
                data: m.extraCheckpoints.map((c) => ({
                    loraId: lora.id,
                    step: c.step,
                    file: c.file,
                    size: c.size ?? null,
                })),
                skipDuplicates: true,
            });
        }
        const counts = await prisma.lora.findUniqueOrThrow({
            where: { id: lora.id },
            select: {
                _count: { select: { checkpoints: true, samples: true } },
            },
        });
        console.log(
            `Чекпоинтов: ${counts._count.checkpoints}, тестовых фото: ${counts._count.samples}`,
        );
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
});
