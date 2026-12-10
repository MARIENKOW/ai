"use client";

import { useMemo } from "react";
import {
    AiModelConfig,
    DatasetImageDto,
    DatasetImageGenerationDto,
    GenerationLoraDto,
    TASK_TIMINGS,
    TaskDto,
} from "@myorg/shared/dto";
import { EngineWait, parseEngineWait } from "@/components/task/engineWait";
import { DescribeMode, GENERATE_SIZES, GenerateSize } from "@myorg/shared/form";
import {
    isActiveTask,
    usePersonaDescriptions,
    usePersonaGenerations,
} from "@/hooks/tanstack/useTasks";
import { useDismissedGenerations } from "@/components/persona/photos/generationDismissed";
import { useNow } from "@/hooks/useNow";

/** Завершённые генерации видны в плашке, пока их не очистили, но не дольше суток */
const RECENT_MS = 24 * 60 * 60 * 1000;

/** Состояние одного фото пакета */
export type GenerationItemState =
    | "queued"
    | "running"
    | "saving"
    | "done"
    | "skipped"
    /** Не сделано: генерация упала, прервалась или её отменили раньше */
    | "missed"
    /** Ошибка этого фото (остальные делались дальше); причина — в error */
    | "failed";

export interface GenerationItem {
    taskId: string;
    /** Номер в пакете (0..count-1) — для крестика */
    index: number;
    state: GenerationItemState;
    /** 0..1 — шаги ComfyUI для идущего */
    progress: number;
    step: number | null;
    steps: number | null;
    /** Идущее фото ждёт ComfyUI (связь пропала) */
    waiting: boolean;
    /** Готовое фото (если уже в наборе — для миниатюры и просмотра) */
    image: DatasetImageDto | null;
    imageId: string | null;
    /** Ошибка этого фото: ключ для человека и сырая ошибка (жучок) */
    error: ItemError | null;
}

/** Фото ещё не готово, но будет: заготовка в сетке и в просмотре */
export const isPendingItem = (item: GenerationItem) =>
    item.state === "queued" ||
    item.state === "running" ||
    item.state === "saving";

/** Ошибка одного фото пакета (result.failed[номер]) */
export interface ItemError {
    error: string;
    errorData: Record<string, unknown> | null;
}

const itemErrors = (result: unknown): Record<string, ItemError> => {
    const failed = (result as { failed?: unknown } | null)?.failed;
    return failed && typeof failed === "object" && !Array.isArray(failed)
        ? (failed as Record<string, ItemError>)
        : {};
};

/**
 * Пакетная задача по набору: генерация / «Дополнить» (generate) или подписи «Подписать фото»
 * (caption — те же плашка, шторка и кнопки, только тексты свои)
 */
export type DatasetBatchKind = "generate" | "caption";

/** Генерация в набор: задача, её фото и сводка */
export interface DatasetGeneration {
    kind: DatasetBatchKind;
    task: TaskDto;
    active: boolean;
    items: GenerationItem[];
    /** Сколько фото будет (без убранных; у завершённой — сколько реально сделано или упало) */
    total: number;
    done: number;
    /** Не сделано из-за ошибки или прерывания */
    failed: number;
    /** Доля текущего фото, 0..1 */
    currentFraction: number;
    /** Отменено крестиком (по фото) */
    cancelledItems: number;
    /** ComfyUI не отвечает — идут попытки переподключения (номер следующей и когда), иначе null */
    engineWait: EngineWait | null;
    /** Продолжается после перезапуска сервера */
    resuming: boolean;
    /** Сколько фото доделает «Доделать N» (несделанные; готовые и отменённые — нет) */
    retryCount: number;
    /** Сколько фото было в запуске — столько сделает «Повторить» */
    repeatCount: number;
    /** «Дополнить»: сколько фото-референсов (0 — обычная генерация) */
    references: number;
    /** Всё о запуске до готовых фото (ⓘ в шторке); у подписей — null */
    launch: GenerationLaunch | null;
}

/** Настройки запуска генерации из её параметров: seed у каждого фото свой, полный промпт собирает сервер */
export interface GenerationLaunch {
    prompt: string;
    negativePrompt: string | null;
    modelId: string;
    /** null — «Дополнить»: размер как у первого фото-образца */
    width: number | null;
    height: number | null;
    /** Размер из окна генерации; у «Дополнить» — null */
    size: GenerateSize | null;
    referenceIds: string[];
    config: AiModelConfig;
    loras: GenerationLoraDto[];
}

/** «Повторить»: окно генерации откроется с настройками запуска и этим количеством */
export interface GenerationRepeat {
    launch: GenerationLaunch;
    count: number;
}

/** «Повторить» из просмотра готового фото: его настройки, одно фото */
export function repeatFromImage(
    g: DatasetImageGenerationDto,
): GenerationRepeat {
    const augmented = g.referenceIds.length > 0;
    // Размер окна генерации — по ширине и высоте фото (у «Дополнить» его нет)
    const size = augmented
        ? null
        : ((Object.keys(GENERATE_SIZES) as GenerateSize[]).find(
              (k) =>
                  GENERATE_SIZES[k].width === g.width &&
                  GENERATE_SIZES[k].height === g.height,
          ) ?? null);
    return {
        launch: {
            prompt: g.prompt,
            negativePrompt: g.negativePrompt,
            modelId: g.modelId,
            width: augmented ? null : g.width,
            height: augmented ? null : g.height,
            size,
            referenceIds: g.referenceIds,
            config: g.config,
            loras: g.loras,
        },
        count: 1,
    };
}

interface GenerateParams {
    datasetId?: string;
    count?: number;
    prompt?: string;
    negativePrompt?: string;
    config?: AiModelConfig;
    size?: GenerateSize;
    modelId?: string;
    /** «Дополнить»: фото-референсы */
    referenceIds?: string[];
    /** Выбранные LoRA (снимок при запуске) */
    loraFiles?: {
        kind?: GenerationLoraDto["kind"];
        id?: string;
        name?: string;
        file?: string;
        strength?: number;
    }[];
}

interface GenerateResult {
    items?: Record<string, string>;
}

/**
 * Генерации в этот набор: идущие и недавно завершённые (до «Очистить»).
 * Данные — задачи с сервера (обновляются по SSE): переживают перезагрузку, видны во всех вкладках.
 */
export function useDatasetGenerations(
    personaId: string,
    datasetId: string,
    images: DatasetImageDto[],
): DatasetGeneration[] {
    const { data } = usePersonaGenerations(personaId);
    const visible = useVisibleTasks(
        data?.data,
        (task) =>
            task.type === "GENERATE_DATASET_IMAGES" &&
            (task.params as GenerateParams).datasetId === datasetId,
    );
    return useMemo(() => {
        const byId = new Map(images.map((i) => [i.id, i]));
        return visible.map((task) => toGeneration(task, byId));
    }, [visible, images]);
}

/**
 * «Подписать фото» в этом наборе: задачи описания с сохранением в подпись (save),
 * идущие и недавние. Одиночное «Описать» в просмотре сюда не попадает (оно без save).
 */
export function useDatasetCaptionings(
    personaId: string,
    datasetId: string,
    images: DatasetImageDto[],
): DatasetGeneration[] {
    const { data } = usePersonaDescriptions(personaId);
    const visible = useVisibleTasks(data?.data, (task) => {
        const params = task.params as DescribeParams;
        return (
            task.type === "DESCRIBE_DATASET_IMAGES" &&
            params.datasetId === datasetId &&
            params.save === true
        );
    });
    return useMemo(() => {
        const byId = new Map(images.map((i) => [i.id, i]));
        return visible.map((task) => toCaptioning(task, byId));
    }, [visible, images]);
}

/** Идущие и недавно завершённые (до «Очистить», не дольше суток), новые сверху */
function useVisibleTasks(
    tasks: TaskDto[] | undefined,
    match: (task: TaskDto) => boolean,
): TaskDto[] {
    const dismissed = useDismissedGenerations();
    // Минутная точность: «недавние» пересчитываются раз в минуту, а не каждую секунду
    const minute = Math.floor(useNow() / 60_000);
    return useMemo(
        () =>
            (tasks ?? [])
                .filter((task) => {
                    if (!match(task)) return false;
                    if (isActiveTask(task)) return true;
                    if (dismissed.has(task.id)) return false;
                    const finished = new Date(
                        task.finishedAt ?? task.createdAt,
                    ).getTime();
                    // На сервере (minute = 0) показываем всё — уточнится в браузере
                    return (
                        minute === 0 || minute * 60_000 - finished < RECENT_MS
                    );
                })
                .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
        // match — новая функция на каждый рендер; данные задачи меняются вместе с tasks
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [tasks, dismissed, minute],
    );
}

interface DescribeParams {
    datasetId?: string;
    imageIds?: string[];
    mode?: DescribeMode;
    save?: boolean;
    modelId?: string;
}

interface DescribeResult {
    items?: Record<string, { imageId?: string; text?: string }>;
    goneItems?: number[];
}

/** Задача «Подписать фото» → та же сводка, что у генерации (фото — уже в наборе, меняется подпись) */
function toCaptioning(
    task: TaskDto,
    images: Map<string, DatasetImageDto>,
): DatasetGeneration {
    const params = task.params as DescribeParams;
    const ids = Array.isArray(params.imageIds) ? params.imageIds : [];
    const result = task.result as DescribeResult | null;
    const ready = result?.items ?? {};
    const gone = new Set(result?.goneItems ?? []);
    const skipped = new Set(task.skipItems);
    const active = isActiveTask(task);
    const waiting = task.stage === "tasks.stage.engineWaiting";
    const currentIndex =
        task.status === "RUNNING" &&
        (task.stage === "tasks.stage.describing" || waiting)
            ? Number(task.stageParams?.current ?? 0) - 1
            : -1;

    const errors = itemErrors(result);
    const items: GenerationItem[] = ids.map((imageId, index) => {
        const doneItem = !!ready[index];
        const running = active && index === currentIndex && !doneItem;
        const error = !doneItem ? (errors[index] ?? null) : null;
        let state: GenerationItemState;
        if ((skipped.has(index) || gone.has(index)) && !doneItem)
            state = "skipped";
        else if (doneItem) state = "done";
        else if (running) state = "running";
        else if (error) state = "failed";
        else if (!active) state = "missed";
        else state = "queued";
        return {
            taskId: task.id,
            index,
            state,
            progress: state === "done" ? 1 : 0,
            step: null,
            steps: null,
            waiting: running && waiting,
            image: images.get(imageId) ?? null,
            imageId,
            error: state === "failed" ? error : null,
        };
    });

    const done = items.filter((i) => i.state === "done").length;
    const missed = items.filter(
        (i) => i.state === "missed" || i.state === "failed",
    ).length;
    const cancelled = task.status === "CANCELLED";
    const skippedCount = items.filter((i) => i.state === "skipped").length;

    return {
        kind: "caption",
        task,
        active,
        items,
        total: cancelled ? done : ids.length - skippedCount,
        done,
        failed: cancelled ? 0 : missed,
        currentFraction: 0,
        cancelledItems: skippedCount,
        engineWait: active ? parseEngineWait(task) : null,
        resuming: active && task.stage === "tasks.stage.resuming",
        retryCount: active ? 0 : missed,
        repeatCount: ids.length,
        references: 0,
        launch: null,
    };
}

function toGeneration(
    task: TaskDto,
    images: Map<string, DatasetImageDto>,
): DatasetGeneration {
    const params = task.params as GenerateParams;
    const count = Number(params.count) || 0;
    const references = Array.isArray(params.referenceIds)
        ? params.referenceIds.length
        : 0;
    const ready = (task.result as GenerateResult | null)?.items ?? {};
    const skipped = new Set(task.skipItems);
    const active = isActiveTask(task);

    // Текущее фото: stageParams.current — номер (с 1) среди всех, включая убранные
    const waiting = task.stage === "tasks.stage.engineWaiting";
    const generating =
        task.status === "RUNNING" &&
        (task.stage === "tasks.stage.generating" ||
            task.stage === "tasks.stage.generatingStep" ||
            waiting);
    const currentIndex = generating
        ? Number(task.stageParams?.current ?? 0) - 1
        : -1;
    const withSteps = task.stage === "tasks.stage.generatingStep";
    const step = withSteps ? Number(task.stageParams?.step ?? 0) : null;
    const steps = withSteps ? Number(task.stageParams?.steps ?? 0) : null;
    const fraction = step !== null && steps ? Math.min(1, step / steps) : 0;

    const errors = itemErrors(task.result);
    const items: GenerationItem[] = [];
    for (let index = 0; index < count; index++) {
        const imageId = ready[index] ?? null;
        const image = imageId ? (images.get(imageId) ?? null) : null;
        const running = active && index === currentIndex && !imageId;
        const error = !imageId ? (errors[index] ?? null) : null;
        let state: GenerationItemState;
        if (skipped.has(index) && !imageId) state = "skipped";
        else if (imageId) state = image || !active ? "done" : "saving";
        else if (running) state = "running";
        else if (error) state = "failed";
        else if (!active) state = "missed";
        else state = "queued";

        items.push({
            taskId: task.id,
            index,
            state,
            progress:
                state === "done" || state === "saving"
                    ? 1
                    : running
                      ? fraction
                      : 0,
            step: running ? step : null,
            steps: running ? steps : null,
            waiting: running && waiting,
            image,
            imageId,
            error: state === "failed" ? error : null,
        });
    }

    const done = items.filter(
        (i) => i.state === "done" || i.state === "saving",
    ).length;
    const missed = items.filter(
        (i) => i.state === "missed" || i.state === "failed",
    ).length;
    // Отменённая пользователем — не ошибка: недоделанные просто не считаем
    const cancelled = task.status === "CANCELLED";
    const skippedCount = items.filter((i) => i.state === "skipped").length;

    return {
        kind: "generate",
        task,
        active,
        items,
        total: cancelled ? done : count - skippedCount,
        done,
        failed: cancelled ? 0 : missed,
        currentFraction:
            currentIndex >= 0 && !ready[currentIndex] ? fraction : 0,
        cancelledItems: skippedCount,
        engineWait: active ? parseEngineWait(task) : null,
        resuming: active && task.stage === "tasks.stage.resuming",
        retryCount: active ? 0 : missed,
        repeatCount: count,
        references,
        launch: toLaunch(params, references),
    };
}

function toLaunch(
    params: GenerateParams,
    references: number,
): GenerationLaunch {
    const size =
        references === 0 && params.size ? GENERATE_SIZES[params.size] : null;
    return {
        prompt: params.prompt ?? "",
        negativePrompt: params.negativePrompt || null,
        modelId: params.modelId ?? "",
        width: size?.width ?? null,
        height: size?.height ?? null,
        size: references === 0 ? (params.size ?? null) : null,
        referenceIds: Array.isArray(params.referenceIds)
            ? params.referenceIds
            : [],
        config: params.config ?? {},
        loras: Array.isArray(params.loraFiles)
            ? params.loraFiles.map((l) => ({
                  kind: l.kind ?? "MODEL",
                  id: l.id ?? l.file ?? "",
                  name: l.name ?? l.file ?? "",
                  file: l.file ?? "",
                  strength: Number(l.strength) || 0,
              }))
            : [],
    };
}

/**
 * Исполнитель, выполнявший генерацию, пропал (нет пульса — перезапуск или падение). null — всё в порядке.
 * autoInSec — не позже чем через сколько аренда истечёт и задачу заберёт живой исполнитель;
 * canCheck — можно «Проверить сейчас». При обычном перезапуске задача возвращается сразу —
 * эта плашка видна только при падении процесса.
 */
export function lostProcess(
    generation: DatasetGeneration,
    now: number,
): { autoInSec: number; canCheckInSec: number } | null {
    const { task } = generation;
    if (task.status !== "RUNNING" || !task.heartbeatAt || now <= 0) return null;
    const silent = now - new Date(task.heartbeatAt).getTime();
    if (silent < TASK_TIMINGS.heartbeatMs * 1.5) return null;
    return {
        autoInSec: Math.max(
            0,
            Math.ceil(
                (TASK_TIMINGS.staleMs + TASK_TIMINGS.idlePollMs - silent) /
                    1000,
            ),
        ),
        canCheckInSec: Math.max(
            0,
            Math.ceil((TASK_TIMINGS.checkAfterMs - silent) / 1000),
        ),
    };
}

/** Сколько секунд осталось — по реальной скорости уже готовых фото (до первого — неизвестно) */
export function estimateLeftSec(
    generation: DatasetGeneration,
    now: number,
): number | null {
    const { task, total, done, currentFraction } = generation;
    if (!generation.active || task.status === "QUEUED") return null;
    if (task.stage === "tasks.stage.checking") return null;
    if (generation.engineWait || generation.resuming) return null;
    const progressed = done + currentFraction;
    const elapsed =
        task.startedAt && now > 0
            ? Math.max(0, (now - new Date(task.startedAt).getTime()) / 1000)
            : 0;
    const perImage = done > 0 && progressed > 0 ? elapsed / progressed : null;
    return perImage ? Math.max(0, perImage * (total - progressed)) : null;
}
