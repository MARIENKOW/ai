/**
 * Выгрузка списка моделей для проекта ai-engines (установка ComfyUI + AI-Toolkit на рабочую
 * машину). Запуск — из ai-engines: `npm run sync` (вызывает этот скрипт и пишет models.json
 * и workflows/). Сам по себе: `pnpm --dir apps/api exec tsx scripts/engines-manifest.ts <папка>`.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { AI_MODELS } from "@/modules/ai-models/registry";
import {
    WEIGHT_SOURCES,
    WEIGHTS_DIR,
} from "@/modules/ai-models/registry/sources";
import { WeightsFile } from "@/modules/ai-models/registry/types";
import {
    buildWorkflow,
    connectedCapabilities,
    workflowFor,
} from "@/modules/ai-models/registry/workflow";

const out = resolve(process.argv[2] ?? "../../../ai-engines");

const fileEntry = (f: WeightsFile) => ({
    dir: WEIGHTS_DIR[f.folder] ?? f.folder,
    name: f.name,
    source: WEIGHT_SOURCES[f.name] ?? null,
});

// Модели со слотами держат версии весов в базе (сайт) — их файлы установщик не знает,
// кладутся руками; в список попадают модели с версиями в коде
const models = AI_MODELS.filter((m) => m.weights.length > 0).map((m) => ({
    id: m.id,
    name: m.name,
    capabilities: connectedCapabilities(m),
    license: m.license ?? null,
    weights: m.weights.map((w) => ({
        id: w.id,
        label: w.label,
        autoDownload: !!w.autoDownload,
        files: w.files.map(fileEntry),
    })),
    // Файлы, которые нужны только при включённой настройке (расширитель, LoRA)
    optional: (m.settings ?? [])
        .filter((s) => s.requiresFiles?.length)
        .map((s) => ({
            setting: s.key,
            files: s.requiresFiles!.map(fileEntry),
        })),
}));

const missing = [
    ...new Set(
        models.flatMap((m) =>
            [
                ...m.weights.flatMap((w) => w.files),
                ...m.optional.flatMap((o) => o.files),
            ]
                .filter((f) => !f.source)
                .map((f) => f.name),
        ),
    ),
];

mkdirSync(out, { recursive: true });
writeFileSync(
    join(out, "models.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), models }, null, 2) +
        "\n",
);

// Воркфлоу в API-формате — открыть в ComfyUI руками (перетащить файл в окно)
const wfDir = join(out, "workflows");
rmSync(wfDir, { recursive: true, force: true });
mkdirSync(wfDir, { recursive: true });
let workflows = 0;
for (const m of AI_MODELS) {
    for (const c of connectedCapabilities(m)) {
        const wf = workflowFor(m, c);
        if (!wf) continue;
        // Версии весов в базе (сайт) — шаблон как есть (файлы в загрузчиках — из шаблона ComfyUI)
        const api = m.weights.length ? buildWorkflow(m, c, {}) : wf.api;
        writeFileSync(
            join(wfDir, `${m.id}__${c.toLowerCase()}.json`),
            JSON.stringify(api, null, 2) + "\n",
        );
        workflows++;
    }
}

console.log(
    `models.json: ${models.length} моделей, workflows/: ${workflows} воркфлоу → ${out}`,
);
if (missing.length) {
    console.log(
        `⚠ Без источника (впишите в registry/sources.ts): ${missing.join(", ")}`,
    );
}
