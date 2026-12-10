"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import { Box, DialogContent, DialogTitle, InputAdornment } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import CloseIcon from "@mui/icons-material/Close";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ModelTrainingIcon from "@mui/icons-material/ModelTraining";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import NotesIcon from "@mui/icons-material/Notes";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { TaskDto } from "@myorg/shared/dto";
import {
    CreateLoraDtoInput,
    CreateLoraSchema,
    LORA_MIN_IMAGES,
    LORA_SAMPLE_PROMPTS_MAX,
} from "@myorg/shared/form";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { defaultSamplePrompts, suggestTriggerWord } from "@myorg/shared/utils";
import { useRouter } from "@/i18n/navigation";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledAlert } from "@/components/ui/StyledAlert";
import LoadingElement from "@/components/feedback/LoadingElement";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormSelect from "@/components/features/form/fields/controlled/FormSelect";
import FormAlert from "@/components/features/form/FormAlert";
import { AiModelOption } from "@/components/aiModels/AiModelBrief";
import { AiModelInfoButton } from "@/components/aiModels/AiModelInfoButton";
import { ModelRunSettings } from "@/components/aiModels/ModelRunSettings";
import { RunSettingsChange } from "@/components/aiModels/AiModelParamsEditor";
import { runSettingsErrors } from "@/components/aiModels/paramErrors";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { personaTabHref } from "@/components/persona/PersonaTabs";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";
import useForm from "@/hooks/useForm";
import {
    useAvailableAiModels,
    useMyAiModelParams,
} from "@/hooks/tanstack/useAiModels";
import { useDataset, useDatasets } from "@/hooks/tanstack/useDatasets";
import {
    isActiveTask,
    usePersonaDescriptions,
    usePersonaGenerations,
} from "@/hooks/tanstack/useTasks";
import { useCreateLora, useLoraConflict } from "@/hooks/tanstack/useLoras";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";

interface Props {
    open: boolean;
    onClose: () => void;
}

/**
 * «Обучить LoRA» — как генерация: базовая модель (ⓘ и «Настроить» — настройки обучения на этот
 * запуск), набор, триггер-слово, проверочные промпты — и обучение пошло. Версий нет:
 * хотите иначе — новая LoRA.
 */
export function CreateLoraDialog({ open, onClose }: Props) {
    const t = useTranslations();
    const persona = useCurrentPersona();
    const bases = useAvailableAiModels(["LORA_TRAINING"]);
    const datasets = useDatasets(persona.id);
    const ready = !bases.isPending && !datasets.isPending;

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle sx={{ pb: 1 }}>
                {t("pages.admin.personas.lorasTab.form.title")}
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                {open && ready ? (
                    <CreateLoraForm onDone={onClose} />
                ) : (
                    <LoadingElement />
                )}
            </DialogContent>
        </StyledDialog>
    );
}

type Values = Omit<CreateLoraDtoInput, "samplePrompts" | "settings">;

function CreateLoraForm({ onDone }: { onDone: () => void }) {
    const t = useTranslations();
    const router = useRouter();
    const { admin } = useAdminAuth();
    const persona = useCurrentPersona();
    const create = useCreateLora(persona.id);
    const conflict = useLoraConflict();

    // Базовые модели: только подключённые к обучению; включённые, но не подключённые — серыми
    const { data: available } = useAvailableAiModels(["LORA_TRAINING"]);
    const all = available?.models ?? [];
    const bases = all.filter((m) => m.connectedFor.includes("LORA_TRAINING"));
    const notConnected = all.filter(
        (m) => !m.connectedFor.includes("LORA_TRAINING"),
    );
    // «Запас» не для обучения — в выборе набора его нет
    const { data: allDatasets } = useDatasets(persona.id);
    const datasets = (allDatasets ?? []).filter((d) => d.kind === "REGULAR");

    const form = useForm<Values>({
        resolver: zodResolver(
            CreateLoraSchema.omit({ samplePrompts: true, settings: true }),
        ) as never,
        defaultValues: {
            name: "",
            note: "",
            baseModelId: "",
            datasetId: datasets[0]?.id ?? "",
            triggerWord: suggestTriggerWord(persona.name),
        },
    });

    // Модель «по умолчанию для обучения», если подключена; иначе первая
    useEffect(() => {
        if (!available || form.getValues("baseModelId")) return;
        const preferred = available.defaults.LORA_TRAINING;
        form.setValue(
            "baseModelId",
            bases.some((m) => m.id === preferred)
                ? preferred!
                : (bases[0]?.id ?? ""),
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [available]);

    const [baseModelId, datasetId, triggerWord] = useWatch({
        control: form.control,
        name: ["baseModelId", "datasetId", "triggerWord"],
    });
    const base = bases.find((m) => m.id === baseModelId);
    const trigger = (triggerWord ?? "").trim().toLowerCase() || "trigger";

    // Название по умолчанию — «Персона · модель», пока его не трогали руками
    useEffect(() => {
        if (!base || form.getFieldState("name").isDirty) return;
        form.setValue("name", `${persona.name} · ${base.name}`, {
            shouldValidate: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [base?.id]);

    // Настройки обучения: мои + «Настроить» на этот запуск
    const params = useMyAiModelParams(baseModelId ?? "", !!base);
    const [run, setRun] = useState<RunSettingsChange>({
        overrides: {},
        invalid: false,
    });
    const [settingsErrors, setSettingsErrors] = useState<
        Record<string, string>
    >({});
    const value = (key: string) =>
        run.overrides[key as keyof typeof run.overrides] ??
        params.data?.params.find((p) => p.key === key)?.value;
    const steps = Number(value("trainSteps") ?? 0);
    const samples = value("trainSamples") === true;
    const sampleStart = Number(value("trainSampleStart") ?? 0);
    const summary =
        base && params.data
            ? t(
                  samples
                      ? "pages.admin.personas.lorasTab.form.settingsSummary"
                      : "pages.admin.personas.lorasTab.form.settingsNoSamples",
                  {
                      steps,
                      every: String(value("trainSaveEvery")),
                      start: sampleStart,
                      lr: String(value("trainLearningRate")),
                      rank: String(value("trainRank")),
                      resolution: String(value("trainResolution")),
                  },
              )
            : null;
    // Проверка начинается не раньше конца — фото будут только на итоговом шаге
    const onlyFinal = !!params.data && samples && sampleStart >= steps;

    // Набор: подписи (у фото без подписи в обучение пойдёт только триггер-слово), занятость
    const dataset = useDataset(persona.id, datasetId || null);
    const images = dataset.data?.images ?? [];
    const missing = images.filter((i) => !i.caption?.trim()).length;
    const photoCount =
        datasets.find((d) => d.id === datasetId)?.imageCount ?? 0;
    const { data: generations } = usePersonaGenerations(persona.id);
    const { data: descriptions } = usePersonaDescriptions(persona.id);
    const datasetBusy = [
        ...(generations?.data ?? []),
        ...(descriptions?.data ?? []),
    ].some(
        (task: TaskDto) =>
            isActiveTask(task) &&
            (task.params as { datasetId?: unknown } | null)?.datasetId ===
                datasetId,
    );
    const blocked = !datasetId
        ? null
        : photoCount < LORA_MIN_IMAGES
          ? "photos"
          : datasetBusy
            ? "datasetBusy"
            : null;

    // Проверочные промпты: по умолчанию — с триггер-словом
    const [prompts, setPrompts] = useState<string[] | null>(null);
    const list = prompts ?? defaultSamplePrompts(trigger);
    const cleaned = list.map((p) => p.trim()).filter(Boolean);

    const openCaptions = () => {
        onDone();
        router.push(
            `${personaTabHref(persona.id, "photos")}?set=${datasetId}&captioning=open`,
        );
    };

    const noBases = bases.length === 0;
    const noDatasets = datasets.length === 0;

    const handleSubmit: CustomSubmitHandler<Values> = async (
        values,
        { setError },
    ) => {
        setSettingsErrors({});
        try {
            await create.mutateAsync({
                name: values.name,
                note: values.note,
                baseModelId: values.baseModelId,
                datasetId: values.datasetId,
                triggerWord: values.triggerWord,
                samplePrompts: cleaned,
                settings:
                    Object.keys(run.overrides).length > 0
                        ? run.overrides
                        : undefined,
            });
            onDone();
        } catch (error) {
            if (conflict(error)) return;
            // Отказ по настройке «Настроить» (закрыта, вне границ) — под её полем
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
                    text: "pages.admin.personas.lorasTab.form.start",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<Values> onSubmit={handleSubmit} form={form}>
                    <Box display="flex" flexDirection="column" gap={2}>
                        {/* Базовая модель: ⓘ и «Настроить» — в одной строке, настройки — под ней */}
                        {noBases ? (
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
                                                "pages.admin.personas.lorasTab.form.openRegistry",
                                            )}
                                        </StyledButton>
                                    ) : undefined
                                }
                            >
                                {t(
                                    "pages.admin.personas.lorasTab.form.noBaseModels",
                                )}
                            </StyledAlert>
                        ) : (
                            <FormSelect<Values>
                                name="baseModelId"
                                label="pages.admin.personas.lorasTab.form.baseModel"
                                options={[...bases, ...notConnected].map(
                                    (m) => ({
                                        value: m.id,
                                        disabled: notConnected.includes(m),
                                        label: (
                                            <AiModelOption
                                                model={m}
                                                capability="LORA_TRAINING"
                                            />
                                        ),
                                    }),
                                )}
                                helperText={
                                    <Box
                                        component="span"
                                        display="inline-flex"
                                        alignItems="flex-start"
                                        gap={0.5}
                                    >
                                        <InfoOutlinedIcon
                                            sx={{ fontSize: 14, mt: "2px" }}
                                        />
                                        {t(
                                            "pages.admin.personas.lorasTab.form.baseModelHint",
                                        )}
                                    </Box>
                                }
                                slotProps={{
                                    select: {
                                        renderValue: (v) =>
                                            bases.find((m) => m.id === v)
                                                ?.name ?? String(v),
                                    },
                                }}
                            />
                        )}
                        {base && (
                            <>
                                {summary && (
                                    <Box
                                        sx={(theme) => ({
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: alpha(
                                                theme.palette.primary.main,
                                                0.06,
                                            ),
                                        })}
                                    >
                                        <StyledTypography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {t(
                                                "pages.admin.personas.lorasTab.form.settings",
                                            )}
                                        </StyledTypography>
                                        <StyledTypography
                                            variant="body2"
                                            fontWeight={600}
                                        >
                                            {summary}
                                        </StyledTypography>
                                    </Box>
                                )}
                                <ModelRunSettings
                                    key={base.id}
                                    model={base}
                                    capability="LORA_TRAINING"
                                    errors={settingsErrors}
                                    onChange={setRun}
                                    actions={<AiModelInfoButton model={base} />}
                                />
                            </>
                        )}
                        {onlyFinal && (
                            <StyledAlert severity="warning">
                                {t(
                                    "pages.admin.personas.lorasTab.form.samplesOnlyFinal",
                                    { start: sampleStart, steps },
                                )}
                            </StyledAlert>
                        )}

                        {/* Набор фото */}
                        {noDatasets ? (
                            <StyledAlert
                                severity="info"
                                action={
                                    <StyledButton
                                        color="inherit"
                                        size="small"
                                        onClick={() => {
                                            onDone();
                                            router.push(
                                                personaTabHref(
                                                    persona.id,
                                                    "photos",
                                                ),
                                            );
                                        }}
                                    >
                                        {t(
                                            "pages.admin.personas.lorasTab.form.openPhotos",
                                        )}
                                    </StyledButton>
                                }
                            >
                                {t(
                                    "pages.admin.personas.lorasTab.form.noDatasets",
                                )}
                            </StyledAlert>
                        ) : (
                            <FormSelect<Values>
                                name="datasetId"
                                label="pages.admin.personas.lorasTab.form.dataset"
                                options={datasets.map((d) => ({
                                    value: d.id,
                                    label: t(
                                        "pages.admin.personas.lorasTab.form.datasetPhotos",
                                        { name: d.name, count: d.imageCount },
                                    ),
                                }))}
                            />
                        )}
                        {blocked && (
                            <Box
                                display="flex"
                                alignItems="center"
                                gap={0.75}
                                color="warning.main"
                            >
                                <InfoOutlinedIcon sx={{ fontSize: 18 }} />
                                <StyledTypography
                                    variant="body2"
                                    color="inherit"
                                >
                                    {t(
                                        `pages.admin.personas.lorasTab.form.blocked.${blocked}`,
                                        { min: LORA_MIN_IMAGES },
                                    )}
                                </StyledTypography>
                            </Box>
                        )}

                        {/* Подписи набора */}
                        {datasetId && (
                            <Box
                                sx={(theme) => ({
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1.5,
                                    p: 1.5,
                                    borderRadius: 2,
                                    bgcolor: alpha(
                                        missing > 0
                                            ? theme.palette.warning.main
                                            : theme.palette.success.main,
                                        0.08,
                                    ),
                                })}
                            >
                                <NotesIcon
                                    sx={{
                                        color:
                                            missing > 0
                                                ? "warning.main"
                                                : "success.main",
                                    }}
                                />
                                <Box flex={1} minWidth={0}>
                                    <StyledTypography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {t(
                                            "pages.admin.personas.lorasTab.form.captions",
                                        )}
                                    </StyledTypography>
                                    <StyledTypography
                                        variant="body2"
                                        fontWeight={600}
                                    >
                                        {dataset.data
                                            ? missing > 0
                                                ? t(
                                                      "pages.admin.personas.lorasTab.form.captionsMissing",
                                                      {
                                                          missing,
                                                          count: images.length,
                                                      },
                                                  )
                                                : t(
                                                      "pages.admin.personas.lorasTab.form.captionsAll",
                                                      { count: images.length },
                                                  )
                                            : "…"}
                                    </StyledTypography>
                                    <StyledTypography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {t(
                                            "pages.admin.personas.lorasTab.form.captionsHint",
                                        )}
                                    </StyledTypography>
                                </Box>
                                {missing > 0 && (
                                    <StyledButton
                                        size="small"
                                        onClick={openCaptions}
                                    >
                                        {t(
                                            "pages.admin.personas.lorasTab.form.captionsOpen",
                                        )}
                                    </StyledButton>
                                )}
                            </Box>
                        )}

                        <FormTextField<Values>
                            name="triggerWord"
                            label="pages.admin.personas.lorasTab.form.triggerWord"
                            autoComplete="off"
                            helperText={t(
                                "pages.admin.personas.lorasTab.form.triggerWordHint",
                            )}
                            slotProps={{
                                input: {
                                    sx: { fontFamily: "monospace" },
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <StyledTooltip
                                                title={t(
                                                    "pages.admin.personas.lorasTab.form.regenerate",
                                                )}
                                            >
                                                <StyledIconButton
                                                    edge="end"
                                                    size="small"
                                                    onClick={() =>
                                                        form.setValue(
                                                            "triggerWord",
                                                            suggestTriggerWord(
                                                                persona.name,
                                                            ),
                                                            {
                                                                shouldDirty: true,
                                                                shouldValidate: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <AutorenewIcon fontSize="small" />
                                                </StyledIconButton>
                                            </StyledTooltip>
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />

                        {/* Проверочные промпты */}
                        <Box display="flex" flexDirection="column" gap={1}>
                            <Box display="flex" alignItems="center" gap={1}>
                                <StyledTypography
                                    variant="subtitle2"
                                    fontWeight={700}
                                    flex={1}
                                >
                                    {t(
                                        "pages.admin.personas.lorasTab.form.prompts",
                                    )}
                                </StyledTypography>
                                <StyledTooltip
                                    title={t(
                                        "pages.admin.personas.lorasTab.form.reset",
                                    )}
                                    placement="top"
                                >
                                    <span>
                                        <StyledIconButton
                                            size="small"
                                            onClick={() => setPrompts(null)}
                                        >
                                            <RestartAltIcon fontSize="small" />
                                        </StyledIconButton>
                                    </span>
                                </StyledTooltip>
                            </Box>
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                            >
                                {t(
                                    "pages.admin.personas.lorasTab.form.promptsHint",
                                )}
                            </StyledTypography>
                            {list.map((prompt, i) => (
                                <Box
                                    key={i}
                                    display="flex"
                                    alignItems="flex-start"
                                    gap={1}
                                >
                                    <StyledTextField
                                        size="small"
                                        fullWidth
                                        multiline
                                        maxRows={4}
                                        value={prompt}
                                        onChange={(e: {
                                            target: { value: string };
                                        }) =>
                                            setPrompts(
                                                list.map((p, j) =>
                                                    j === i
                                                        ? e.target.value
                                                        : p,
                                                ),
                                            )
                                        }
                                    />
                                    <StyledTooltip
                                        title={t(
                                            "pages.admin.personas.lorasTab.form.removePrompt",
                                        )}
                                        placement="top"
                                    >
                                        <span>
                                            <StyledIconButton
                                                size="small"
                                                onClick={() =>
                                                    setPrompts(
                                                        list.filter(
                                                            (_, j) => j !== i,
                                                        ),
                                                    )
                                                }
                                            >
                                                <CloseIcon fontSize="small" />
                                            </StyledIconButton>
                                        </span>
                                    </StyledTooltip>
                                </Box>
                            ))}
                            {list.length < LORA_SAMPLE_PROMPTS_MAX && (
                                <Box>
                                    <StyledButton
                                        size="small"
                                        startIcon={<AddIcon />}
                                        onClick={() =>
                                            setPrompts([
                                                ...list,
                                                `photo of ${trigger}, `,
                                            ])
                                        }
                                    >
                                        {t(
                                            "pages.admin.personas.lorasTab.form.addPrompt",
                                        )}
                                    </StyledButton>
                                </Box>
                            )}
                        </Box>

                        <FormTextField<Values>
                            name="name"
                            label="pages.admin.personas.lorasTab.form.name"
                            autoComplete="off"
                        />
                        <FormTextField<Values>
                            name="note"
                            label="pages.admin.personas.lorasTab.form.note"
                            multiline
                            minRows={2}
                            helperText={t("form.optional")}
                        />

                        <StyledAlert severity="info">
                            {t("pages.admin.personas.lorasTab.form.time")}
                        </StyledAlert>

                        <FormAlert />

                        <Box
                            display="flex"
                            flexDirection={{ xs: "column", sm: "row" }}
                            gap={1}
                        >
                            <StyledButton
                                fullWidth
                                variant="outlined"
                                onClick={onDone}
                            >
                                {t("common.cancel")}
                            </StyledButton>
                            <StyledButton
                                fullWidth
                                type="submit"
                                variant="contained"
                                startIcon={<ModelTrainingIcon />}
                                disabled={
                                    noBases ||
                                    noDatasets ||
                                    !!blocked ||
                                    run.invalid
                                }
                                loading={form.formState.isSubmitting}
                            >
                                {t("pages.admin.personas.lorasTab.form.start")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
