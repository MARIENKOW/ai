"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { DatasetImageDto, PersonaDatasetDto } from "@myorg/shared/dto";
import {
    GENERATE_COUNT_PRESETS,
    GENERATE_DEFAULT_SIZE,
    GENERATE_MAX_COUNT,
    GenerateDatasetImagesDtoInput,
    GenerateDatasetImagesSchema,
    LoraPick,
} from "@myorg/shared/form";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { useRouter } from "@/i18n/navigation";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledAlert } from "@/components/ui/StyledAlert";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { StyledTypography } from "@/components/ui/StyledTypography";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FieldControll from "@/components/wrappers/form/FieldControll";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormSelect from "@/components/features/form/fields/controlled/FormSelect";
import FormAlert from "@/components/features/form/FormAlert";
import { AiModelOption } from "@/components/aiModels/AiModelBrief";
import { AiModelInfoButton } from "@/components/aiModels/AiModelInfoButton";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";
import useForm from "@/hooks/useForm";
import {
    useAvailableAiModels,
    useMyAiModelParams,
} from "@/hooks/tanstack/useAiModels";
import { useTaskCache } from "@/hooks/tanstack/useTasks";
import {
    ModelRunSettings,
    SeedIssue,
} from "@/components/aiModels/ModelRunSettings";
import { formatSettingValue } from "@/components/aiModels/settingValue";
import { GenerationRepeat } from "@/components/persona/photos/useDatasetGenerations";
import { LoraPicker, lorasReady } from "@/components/aiModels/LoraPicker";
import { useLoraOptions } from "@/hooks/tanstack/useLoras";
import { RunSettingsChange } from "@/components/aiModels/AiModelParamsEditor";
import { runSettingsErrors } from "@/components/aiModels/paramErrors";
import {
    augmentDatasetImages,
    generateDatasetImages,
} from "@/hooks/tanstack/useDatasetMutations";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

type Values = GenerateDatasetImagesDtoInput;

interface Props {
    personaId: string;
    /** Набор, из которого открыли окно */
    dataset: PersonaDatasetDto;
    /** Начальный промпт («Сгенерировать по описанию» из «Описать фото») */
    initialPrompt?: string;
    /**
     * «Дополнить»: 1–4 фото персоны — новые фото той же персоны по ним (модель правки по фото).
     * Без размера и негатива: размер — как у первого фото
     */
    references?: DatasetImageDto[];
    /**
     * «Повторить»: окно заполнено настройками прошлого запуска. Чего уже нет (модель, LoRA,
     * настройка, фото-образец) — подставляется то, что есть, и внизу — предупреждение
     */
    repeat?: GenerationRepeat;
    onDone: () => void;
    onCancel: () => void;
}

/** Предупреждение «Повторить»: чего из прошлого запуска уже нет (крестиком — убрать) */
interface RepeatWarning {
    id: string;
    text: string;
}

/**
 * Окно «Сгенерировать»: промпт, сколько, модель («Настроить», ⓘ — описание).
 * Фото — в набор, из которого открыли; размер — стандартный.
 * С references — «Дополнить»: те же поля, кроме негатива, плюс превью фото-референсов
 */
export default function DatasetGenerateForm({
    personaId,
    dataset,
    initialPrompt,
    references,
    repeat,
    onDone,
    onCancel,
}: Props) {
    const augment = (references?.length ?? 0) > 0;
    const capability = augment ? "IMAGE_EDIT" : "TEXT_TO_IMAGE";
    const t = useTranslations();
    const router = useRouter();
    const { admin } = useAdminAuth();
    const persona = useCurrentPersona();
    const { syncAll } = useTaskCache();
    const { data: available, isPending: modelsLoading } = useAvailableAiModels([
        capability,
    ]);
    // Генерировать можно только моделями, подключёнными к ComfyUI для этого действия;
    // включённые, но не подключённые — в списке серыми, чтобы было видно, почему их нельзя выбрать
    const models = (available?.models ?? []).filter((m) =>
        m.connectedFor.includes(capability),
    );
    const notConnected = (available?.models ?? []).filter(
        (m) => !m.connectedFor.includes(capability),
    );

    const form = useForm<Values>({
        resolver: zodResolver(GenerateDatasetImagesSchema) as never,
        defaultValues: {
            prompt: repeat?.launch.prompt ?? initialPrompt ?? "",
            negativePrompt: repeat?.launch.negativePrompt ?? "",
            // По умолчанию — одно фото (и для генерации, и для «Дополнить»)
            count: repeat?.count ?? 1,
            size: repeat?.launch.size ?? GENERATE_DEFAULT_SIZE,
            datasetId: dataset.id,
            modelId: "",
        },
    });

    // «Повторить»: чего из прошлого запуска уже нет. Фото-образцы — сразу (окно открыли с найденными)
    const [warnings, setWarnings] = useState<RepeatWarning[]>(() => {
        const wanted = repeat?.launch.referenceIds.length ?? 0;
        const found = references?.length ?? 0;
        if (wanted === 0 || found === wanted) return [];
        return [
            {
                id: "references",
                text:
                    found === 0
                        ? t("pages.admin.personas.photos.repeat.referencesGone")
                        : t(
                              "pages.admin.personas.photos.repeat.referencesMissing",
                              { count: wanted - found },
                          ),
            },
        ];
    });
    const addWarnings = (list: RepeatWarning[]) =>
        setWarnings((prev) => [
            ...prev.filter((w) => !list.some((x) => x.id === w.id)),
            ...list,
        ]);

    // Модель: при «Повторить» — та же, если подключена; иначе по умолчанию для действия
    // («фото по тексту» / «правка по фото»), если подключена; иначе первая
    useEffect(() => {
        if (!available || form.getValues("modelId")) return;
        const preferred = available.defaults[capability];
        const fallback = models.some((m) => m.id === preferred)
            ? preferred!
            : (models[0]?.id ?? "");
        const wanted = repeat?.launch.modelId;
        const next =
            wanted && models.some((m) => m.id === wanted) ? wanted : fallback;
        form.setValue("modelId", next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [available]);

    const modelId = useWatch({ control: form.control, name: "modelId" });
    const selected = models.find((m) => m.id === modelId);
    // «Повторить»: модели прошлого запуска нет или она не подключена — сказать, что выбрано вместо
    // (один раз, когда модель выбрана; дальше пользователь меняет её сам)
    const [modelChecked, setModelChecked] = useState(!repeat);
    if (!modelChecked && available && (modelId || models.length === 0)) {
        const wanted = repeat!.launch.modelId;
        if (modelId !== wanted) {
            const name = (id: string) =>
                available.models.find((m) => m.id === id)?.name ?? id;
            addWarnings([
                {
                    id: "model",
                    text: modelId
                        ? t("pages.admin.personas.photos.repeat.modelMissing", {
                              model: name(wanted),
                              chosen: name(modelId),
                          })
                        : t(
                              "pages.admin.personas.photos.repeat.modelMissingNone",
                              { model: name(wanted) },
                          ),
                },
            ]);
        }
        setModelChecked(true);
    }
    // «Настроить»: изменения на этот запуск (поверх моих значений) и ошибки по ним с сервера
    const [run, setRun] = useState<RunSettingsChange>({
        overrides: {},
        invalid: false,
    });
    // Мои значения настроек выбранной модели (у версии весов этого запуска):
    // негатив работает, только если cfg > 1
    const runWeights =
        typeof run.overrides.weights === "string"
            ? run.overrides.weights
            : undefined;
    const myParams = useMyAiModelParams(
        selected?.id ?? "",
        !!selected,
        runWeights,
    );
    const [settingsErrors, setSettingsErrors] = useState<
        Record<string, string>
    >({});
    const settings =
        Object.keys(run.overrides).length > 0 ? run.overrides : undefined;
    // LoRA: можно не выбирать, одну или несколько; список — под выбранную модель
    const [loras, setLoras] = useState<LoraPick[]>(
        () =>
            repeat?.launch.loras.map(({ kind, id, strength }) => ({
                kind,
                id,
                strength,
            })) ?? [],
    );
    const loraOptions = useLoraOptions(
        persona.id,
        selected?.id ?? null,
        capability,
    );
    // «Повторить»: LoRA прошлого запуска сверяем со списком выбранной модели один раз —
    // недоступные убираем с предупреждением
    const [lorasChecked, setLorasChecked] = useState(
        !repeat || repeat.launch.loras.length === 0,
    );
    if (!lorasChecked && selected && loraOptions.data) {
        const byKey = new Map(
            loraOptions.data.map((o) => [`${o.kind}:${o.id}`, o]),
        );
        const lost: RepeatWarning[] = [];
        const kept = repeat!.launch.loras.filter((l) => {
            const option = byKey.get(`${l.kind}:${l.id}`);
            if (option?.available) return true;
            lost.push({
                id: `lora:${l.kind}:${l.id}`,
                text: t(
                    option?.reason === "noFile"
                        ? "pages.admin.personas.photos.repeat.loraNoFile"
                        : option?.reason === "noCheckpoint"
                          ? "pages.admin.personas.photos.repeat.loraNoCheckpoint"
                          : "pages.admin.personas.photos.repeat.loraGone",
                    { lora: l.name, model: selected.name },
                ),
            });
            return false;
        });
        setLoras(
            kept.map(({ kind, id, strength }) => ({ kind, id, strength })),
        );
        if (lost.length) addWarnings(lost);
        setLorasChecked(true);
    }
    // «Повторить»: настройки прошлого запуска — только той же модели и один раз
    const [settingsSeeded, setSettingsSeeded] = useState(false);
    const seed =
        repeat && !settingsSeeded && selected?.id === repeat.launch.modelId
            ? repeat.launch.config
            : undefined;
    const handleSeedIssues = (issues: SeedIssue[]) => {
        setSettingsSeeded(true);
        if (!selected || issues.length === 0) return;
        const setting = (key: string) =>
            t(`pages.admin.aiModels.settings.${key}.label` as never);
        const value = (key: string, v: SeedIssue["value"]) =>
            formatSettingValue(selected, key, v, t as never);
        addWarnings(
            issues.map((i) => ({
                id: `setting:${i.key}`,
                text: t(
                    `pages.admin.personas.photos.repeat.setting.${i.reason}`,
                    {
                        setting: setting(i.key),
                        value: value(i.key, i.value),
                        used: value(i.key, i.used),
                    },
                ),
            })),
        );
    };
    const lorasOk = lorasReady(loras, loraOptions.data);
    const myCfg =
        run.overrides.cfg ??
        myParams.data?.params.find((p) => p.key === "cfg")?.value;
    const negativeWorks =
        !!selected?.negativeInput &&
        (myParams.data
            ? typeof myCfg === "number" && myCfg > 1
            : selected.supportsNegative);
    const noModels = !modelsLoading && models.length === 0;

    const handleSubmit: CustomSubmitHandler<Values> = async (
        values,
        { setError },
    ) => {
        setSettingsErrors({});
        try {
            if (augment) {
                await augmentDatasetImages(personaId, dataset.id, {
                    prompt: values.prompt,
                    count: Number(values.count),
                    datasetId: dataset.id,
                    modelId: values.modelId || undefined,
                    referenceIds: references!.map((r) => r.id),
                    settings,
                    loras,
                });
                syncAll();
                snackbarSuccess(
                    t("pages.admin.personas.photos.augment.started"),
                );
                onDone();
                return;
            }
            await generateDatasetImages(personaId, dataset.id, {
                prompt: values.prompt,
                // Только для моделей, где негатив работает (cfg > 1)
                negativePrompt: negativeWorks
                    ? values.negativePrompt || undefined
                    : undefined,
                count: Number(values.count),
                // Выбора размера в форме нет: стандартный, у «Повторить» — как был
                size: values.size ?? GENERATE_DEFAULT_SIZE,
                datasetId: dataset.id,
                modelId: values.modelId || undefined,
                settings,
                loras,
            });
            syncAll();
            snackbarSuccess(t("pages.admin.personas.photos.generate.started"));
            onDone();
        } catch (error) {
            // Отказ по настройке «Настроить» (закрыта, вне границ, нет файлов) — под её полем
            setSettingsErrors(runSettingsErrors(error));
            errorFormHandlerWithAlert({
                error,
                t,
                formValues: values,
                setError,
            });
        }
    };

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: "pages.admin.personas.photos.generate.submit",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<Values> onSubmit={handleSubmit} form={form}>
                    <Box display="flex" flexDirection="column" gap={2}>
                        {augment && (
                            <ReferencesPreview images={references ?? []} />
                        )}
                        <FormTextField<Values>
                            name="prompt"
                            label={
                                augment
                                    ? "pages.admin.personas.photos.augment.prompt"
                                    : "pages.admin.personas.photos.generate.prompt"
                            }
                            multiline
                            minRows={3}
                            autoFocus
                            helperText={t(
                                augment
                                    ? "pages.admin.personas.photos.augment.promptHint"
                                    : "pages.admin.personas.photos.generate.promptHint",
                            )}
                        />

                        {!augment && negativeWorks && (
                            <FormTextField<Values>
                                name="negativePrompt"
                                label="pages.admin.personas.photos.generate.negative"
                                multiline
                                minRows={2}
                                helperText={t(
                                    "pages.admin.personas.photos.generate.negativeHint",
                                )}
                            />
                        )}

                        {/* Сколько: чипы и своё число */}
                        <FieldControll<Values> name="count">
                            {({ field, fieldState: { error } }) => (
                                <Box>
                                    <StyledTypography
                                        variant="caption"
                                        color="text.secondary"
                                        fontWeight={600}
                                        display="block"
                                        mb={0.75}
                                    >
                                        {t(
                                            "pages.admin.personas.photos.generate.count",
                                        )}
                                    </StyledTypography>
                                    <Box
                                        display="flex"
                                        alignItems="center"
                                        gap={1}
                                        flexWrap="wrap"
                                    >
                                        {GENERATE_COUNT_PRESETS.map((n) => (
                                            <StyledChip
                                                key={n}
                                                label={n}
                                                clickable
                                                color={
                                                    Number(field.value) === n
                                                        ? "primary"
                                                        : "default"
                                                }
                                                variant={
                                                    Number(field.value) === n
                                                        ? "filled"
                                                        : "outlined"
                                                }
                                                onClick={() =>
                                                    field.onChange(n)
                                                }
                                                sx={{
                                                    minWidth: 48,
                                                    fontWeight: 700,
                                                }}
                                            />
                                        ))}
                                        <StyledTextField
                                            size="small"
                                            type="number"
                                            label={t(
                                                "pages.admin.personas.photos.generate.custom",
                                            )}
                                            value={field.value ?? ""}
                                            onChange={(e) =>
                                                field.onChange(e.target.value)
                                            }
                                            error={!!error}
                                            slotProps={{
                                                htmlInput: {
                                                    min: 1,
                                                    max: GENERATE_MAX_COUNT,
                                                },
                                            }}
                                            sx={{ width: 96 }}
                                        />
                                    </Box>
                                    {error?.message && (
                                        <StyledTypography
                                            variant="caption"
                                            color="error.main"
                                        >
                                            {t(error.message as never)}
                                        </StyledTypography>
                                    )}
                                </Box>
                            )}
                        </FieldControll>

                        {noModels ? (
                            <StyledAlert
                                severity="warning"
                                action={
                                    admin?.role === "SUPERADMIN" ? (
                                        <StyledButton
                                            color="inherit"
                                            size="small"
                                            onClick={() =>
                                                router.push(
                                                    FULL_PATH_ROUTE.admin
                                                        .aiModels.path,
                                                )
                                            }
                                        >
                                            {t(
                                                "pages.admin.personas.photos.generate.openRegistry",
                                            )}
                                        </StyledButton>
                                    ) : undefined
                                }
                            >
                                {t(
                                    augment
                                        ? "pages.admin.personas.photos.augment.noModels"
                                        : "pages.admin.personas.photos.generate.noModels",
                                )}
                            </StyledAlert>
                        ) : (
                            models.length + notConnected.length > 1 && (
                                <FormSelect<Values>
                                    name="modelId"
                                    label="pages.admin.personas.photos.generate.model"
                                    disabled={modelsLoading}
                                    options={[...models, ...notConnected].map(
                                        (m) => ({
                                            value: m.id,
                                            disabled: notConnected.includes(m),
                                            label: (
                                                <AiModelOption
                                                    model={m}
                                                    capability={capability}
                                                />
                                            ),
                                        }),
                                    )}
                                    slotProps={{
                                        select: {
                                            renderValue: (v) =>
                                                models.find((m) => m.id === v)
                                                    ?.name ?? String(v),
                                        },
                                    }}
                                />
                            )
                        )}
                        {selected && (
                            // Одна строка: «Настроить» и ⓘ (описание модели в окне); настройки — под ней
                            <ModelRunSettings
                                key={selected.id}
                                model={selected}
                                capability={capability}
                                errors={settingsErrors}
                                onChange={setRun}
                                seed={seed}
                                onSeedIssues={handleSeedIssues}
                                actions={<AiModelInfoButton model={selected} />}
                            />
                        )}
                        {selected && (
                            <LoraPicker
                                options={loraOptions.data}
                                loading={loraOptions.isPending}
                                value={loras}
                                onChange={setLoras}
                                error={form.formState.errors.loras?.message}
                            />
                        )}

                        {/* «Повторить»: чего из прошлого запуска уже нет — каждое можно закрыть */}
                        {warnings.map((w) => (
                            <StyledAlert
                                key={w.id}
                                severity="warning"
                                onClose={() =>
                                    setWarnings((prev) =>
                                        prev.filter((x) => x.id !== w.id),
                                    )
                                }
                            >
                                {w.text}
                            </StyledAlert>
                        ))}

                        <FormAlert />

                        <Box
                            display="flex"
                            flexDirection={{ xs: "column", sm: "row" }}
                            gap={1}
                        >
                            <StyledButton
                                fullWidth
                                variant="outlined"
                                onClick={onCancel}
                            >
                                {t("common.cancel")}
                            </StyledButton>
                            <StyledButton
                                fullWidth
                                type="submit"
                                variant="contained"
                                startIcon={
                                    augment ? (
                                        <AutoFixHighIcon />
                                    ) : (
                                        <AutoAwesomeIcon />
                                    )
                                }
                                disabled={
                                    noModels ||
                                    modelsLoading ||
                                    run.invalid ||
                                    !lorasOk ||
                                    // «Повторить»: пока подставляются прошлые настройки и LoRA
                                    !!seed ||
                                    !lorasChecked
                                }
                                loading={form.formState.isSubmitting}
                            >
                                {t(
                                    augment
                                        ? "pages.admin.personas.photos.augment.submit"
                                        : "pages.admin.personas.photos.generate.submit",
                                )}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}

/** «Дополнить»: фото-референсы, по которым будут новые фото (первое задаёт размер) */
function ReferencesPreview({ images }: { images: DatasetImageDto[] }) {
    const t = useTranslations();
    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                flexDirection: "column",
                gap: 1,
                p: 1.25,
                borderRadius: 2,
                bgcolor: alpha(theme.palette.primary.main, 0.06),
            })}
        >
            <StyledTypography variant="caption" fontWeight={600}>
                {t("pages.admin.personas.photos.augment.references", {
                    count: images.length,
                })}
            </StyledTypography>
            <Box display="flex" gap={1} flexWrap="wrap">
                {images.map((image, i) => (
                    <Box
                        key={image.id}
                        component="img"
                        src={(image.train ?? image.original).url}
                        alt=""
                        sx={(theme) => ({
                            width: 72,
                            height: 72,
                            objectFit: "cover",
                            borderRadius: 1.5,
                            outline:
                                i === 0
                                    ? `2px solid ${theme.palette.primary.main}`
                                    : "none",
                        })}
                    />
                ))}
            </Box>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                lineHeight={1.4}
            >
                {t("pages.admin.personas.photos.augment.referencesHint")}
            </StyledTypography>
        </Box>
    );
}
