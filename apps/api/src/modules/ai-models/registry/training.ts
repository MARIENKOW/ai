import { AiModelConfig } from "@myorg/shared/dto";
import { AiToolkitJobConfig } from "@/infrastructure/ai-toolkit/ai-toolkit.types";
import { ModelDefinition } from "@/modules/ai-models/registry/types";
import { resolveConfig } from "@/modules/ai-models/registry/workflow";

/** Что подставить в конфиг обучения помимо настроек модели */
export interface TrainingRunInput {
    /** Имя задачи в AI-Toolkit = имя папки результатов и файлов LoRA */
    name: string;
    /** Папка результатов AI-Toolkit (его TRAINING_FOLDER) */
    trainingFolder: string;
    /** Папка набора на машине с AI-Toolkit (фото + .txt подписи) */
    datasetPath: string;
    /** Триггер-слово персоны: AI-Toolkit подставит его вместо [trigger] и в подписи без него */
    triggerWord: string;
    /** Проверочные промпты для тестовых фото (с триггер-словом) */
    samplePrompts: readonly string[];
    seed?: number;
    /** Папка моделей на машине с AI-Toolkit (AITOOLKIT_MODELS_DIR): есть — берём recipe.local */
    modelsDir?: string;
}

const TRAINING_SEED = 42;

/**
 * Конфиг обучения LoRA для AI-Toolkit (то же, что его YAML, объектом): рецепт модели
 * + настройки обучения из снимка задачи (неподходящие заменит реестр).
 * Бросает, если у модели нет рецепта.
 */
export function buildAiToolkitConfig(
    model: ModelDefinition,
    snapshot: AiModelConfig,
    input: TrainingRunInput,
): AiToolkitJobConfig {
    const recipe = model.training?.aiToolkit;
    if (!recipe) {
        throw new Error(`Model ${model.id} has no AI-Toolkit training recipe`);
    }
    const c = resolveConfig(model, snapshot);
    const steps = c.trainSteps as number;
    const saveEvery = c.trainSaveEvery as number;
    const quantize = c.trainQuantize as boolean;
    // Локальные файлы модели на машине с AI-Toolkit (не качать с HF) — пути от папки моделей
    const dir = input.modelsDir?.trim().replace(/[\\/]+$/, "");
    const local = dir && recipe.local ? recipe.local : null;
    const inDir = (rel: string) => `${dir}/${rel}`;
    // Тестовые фото — только на чекпоинтах (иначе шаг с фото нельзя выбрать), начиная с trainSampleStart;
    // на итоговом шаге AI-Toolkit делает их всегда (если включены)
    const sampling =
        (c.trainSamples as boolean) && input.samplePrompts.length > 0;

    return {
        job: "extension",
        config: {
            name: input.name,
            process: [
                {
                    type: "diffusion_trainer",
                    training_folder: input.trainingFolder,
                    // Устройство AI-Toolkit выбирает сам (на Mac — mps)
                    device: "cuda",
                    trigger_word: input.triggerWord,
                    performance_log_every: 10,
                    network: {
                        type: "lora",
                        linear: c.trainRank,
                        linear_alpha: c.trainAlpha,
                        network_kwargs: { ignore_if_contains: [] },
                    },
                    save: {
                        dtype: "bf16",
                        save_every: saveEvery,
                        // Храним все чекпоинты: лучший шаг выбирают по сетке тестовых фото
                        max_step_saves_to_keep:
                            Math.ceil(steps / saveEvery) + 1,
                        save_format: "diffusers",
                        push_to_hub: false,
                    },
                    datasets: [
                        {
                            folder_path: input.datasetPath,
                            caption_ext: "txt",
                            default_caption: input.triggerWord,
                            caption_dropout_rate: c.trainCaptionDropout,
                            cache_latents_to_disk: true,
                            cache_text_embeddings: c.trainCacheText === true,
                            is_reg: false,
                            network_weight: 1,
                            resolution: String(c.trainResolution)
                                .split(",")
                                .map(Number),
                            num_repeats: 1,
                            flip_x: false,
                            flip_y: false,
                        },
                    ],
                    train: {
                        batch_size: c.trainBatch,
                        steps,
                        gradient_accumulation: 1,
                        train_unet: true,
                        train_text_encoder: false,
                        gradient_checkpointing: true,
                        noise_scheduler: "flowmatch",
                        optimizer: c.trainOptimizer,
                        content_or_style: c.trainFocus,
                        optimizer_params: { weight_decay: 1e-4 },
                        unload_text_encoder: false,
                        cache_text_embeddings: c.trainCacheText === true,
                        lr: c.trainLearningRate,
                        ema_config: { use_ema: false, ema_decay: 0.99 },
                        dtype: "bf16",
                        // Тестовые фото до обучения не нужны — только по ходу
                        skip_first_sample: true,
                        disable_sampling: !sampling,
                        loss_type: "mse",
                        ...recipe.train,
                    },
                    logging: { log_every: 1, use_ui_logger: true },
                    model: {
                        name_or_path: local
                            ? inDir(local.nameOrPath)
                            : recipe.nameOrPath,
                        ...(recipe.extrasNameOrPath && {
                            extras_name_or_path: recipe.extrasNameOrPath,
                        }),
                        ...(recipe.assistantLoraPath && {
                            assistant_lora_path: recipe.assistantLoraPath,
                        }),
                        arch: recipe.arch,
                        quantize,
                        qtype: "qfloat8",
                        quantize_te: quantize,
                        qtype_te: "qfloat8",
                        low_vram: c.trainLowVram,
                        model_kwargs: {},
                        ...recipe.model,
                        ...(local?.modelKwargs && {
                            model_kwargs: {
                                ...((recipe.model?.model_kwargs as
                                    | Record<string, unknown>
                                    | undefined) ?? {}),
                                ...Object.fromEntries(
                                    Object.entries(local.modelKwargs).map(
                                        ([k, rel]) => [k, inDir(rel)],
                                    ),
                                ),
                            },
                        }),
                    },
                    sample: {
                        sampler: recipe.sample.sampler,
                        sample_every: saveEvery,
                        sample_start_step: c.trainSampleStart,
                        width: recipe.sample.width,
                        height: recipe.sample.height,
                        samples: input.samplePrompts.map((prompt) => ({
                            prompt,
                        })),
                        neg: "",
                        seed: input.seed ?? TRAINING_SEED,
                        // Один seed на все шаги — сетка сравнима по шагам
                        walk_seed: false,
                        guidance_scale: recipe.sample.guidance,
                        sample_steps: recipe.sample.steps,
                    },
                },
            ],
        },
        meta: { name: input.name, version: "1.0" },
    };
}
