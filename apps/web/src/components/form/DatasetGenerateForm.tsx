"use client";

import { useEffect } from "react";
import { useWatch } from "react-hook-form";
import {
    Box,
    FormControlLabel,
    Switch,
    ToggleButton,
    ToggleButtonGroup,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import CropPortraitIcon from "@mui/icons-material/CropPortrait";
import CropSquareIcon from "@mui/icons-material/CropSquare";
import CropLandscapeIcon from "@mui/icons-material/CropLandscape";
import ScheduleIcon from "@mui/icons-material/Schedule";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { DatasetImageDto, PersonaDatasetDto } from "@myorg/shared/dto";
import {
    GENERATE_COUNT_PRESETS,
    GENERATE_DEFAULT_SIZE,
    GENERATE_MAX_COUNT,
    GENERATE_SIZE_KEYS,
    GENERATE_SIZES,
    GenerateDatasetImagesDtoInput,
    GenerateDatasetImagesSchema,
    GenerateSize,
} from "@myorg/shared/form";
import { AvailableLanguage } from "@myorg/shared/i18n";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { buildAppearancePrompt, formatDuration } from "@myorg/shared/utils";
import { useRouter } from "@/i18n/navigation";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { useDatasetName } from "@/components/persona/photos/useDatasetName";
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
import {
    AiModelBrief,
    AiModelOption,
} from "@/components/aiModels/AiModelBrief";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";
import useForm from "@/hooks/useForm";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { useTaskCache } from "@/hooks/tanstack/useTasks";
import {
    augmentDatasetImages,
    generateDatasetImages,
} from "@/hooks/tanstack/useDatasetMutations";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

const SIZE_ICON: Record<GenerateSize, React.ReactElement> = {
    portrait: <CropPortraitIcon />,
    square: <CropSquareIcon />,
    landscape: <CropLandscapeIcon />,
};

type Values = GenerateDatasetImagesDtoInput;

interface Props {
    personaId: string;
    /** Набор, из которого открыли окно */
    dataset: PersonaDatasetDto;
    /** «Запас» персоны — второй вариант «куда положить» */
    reserve?: PersonaDatasetDto;
    /** Начальный промпт («Сгенерировать по описанию» из «Описать фото») */
    initialPrompt?: string;
    /**
     * «Дополнить»: 1–4 фото персоны — новые фото той же персоны по ним (модель правки по фото).
     * Без размера и негатива: размер — как у первого фото
     */
    references?: DatasetImageDto[];
    onDone: () => void;
    onCancel: () => void;
}

/**
 * Окно «Сгенерировать»: промпт, сколько, размер, куда, паспорт, модель, оценка времени.
 * С references — «Дополнить»: те же поля, кроме размера и негатива, плюс превью фото-референсов
 */
export default function DatasetGenerateForm({
    personaId,
    dataset,
    reserve,
    initialPrompt,
    references,
    onDone,
    onCancel,
}: Props) {
    const augment = (references?.length ?? 0) > 0;
    const capability = augment ? "IMAGE_EDIT" : "TEXT_TO_IMAGE";
    const t = useTranslations();
    const locale = useLocale() as AvailableLanguage;
    const router = useRouter();
    const { admin } = useAdminAuth();
    const persona = useCurrentPersona();
    const nameOf = useDatasetName();
    const { syncAll } = useTaskCache();
    const { data: available, isPending: modelsLoading } = useAvailableAiModels([
        capability,
    ]);
    // Генерировать можно только моделями, подключёнными к ComfyUI
    const models = (available?.models ?? []).filter((m) => m.connected);

    const form = useForm<Values>({
        resolver: zodResolver(GenerateDatasetImagesSchema) as never,
        defaultValues: {
            prompt: initialPrompt ?? "",
            negativePrompt: "",
            count: 4,
            size: GENERATE_DEFAULT_SIZE,
            usePassport: true,
            datasetId: dataset.id,
            modelId: "",
        },
    });

    // Модель по умолчанию для действия («фото по тексту» / «правка по фото»), если подключена; иначе первая
    useEffect(() => {
        if (!available || form.getValues("modelId")) return;
        const preferred = available.defaults[capability];
        const next = models.some((m) => m.id === preferred)
            ? preferred!
            : (models[0]?.id ?? "");
        form.setValue("modelId", next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [available]);

    const [count, usePassport, modelId] = useWatch({
        control: form.control,
        name: ["count", "usePassport", "modelId"],
    });
    const selected = models.find((m) => m.id === modelId);
    const passport = buildAppearancePrompt(persona.appearance);
    const perImage = selected?.resources.secondsPerImage;
    const total = Number(count) || 0;
    const estimate =
        perImage && total > 0
            ? formatDuration(perImage * total * 1000, locale)
            : null;
    const noModels = !modelsLoading && models.length === 0;

    const handleSubmit: CustomSubmitHandler<Values> = async (
        values,
        { setError },
    ) => {
        try {
            if (augment) {
                await augmentDatasetImages(personaId, dataset.id, {
                    prompt: values.prompt,
                    count: Number(values.count),
                    usePassport: values.usePassport ?? true,
                    datasetId: values.datasetId || dataset.id,
                    modelId: values.modelId || undefined,
                    referenceIds: references!.map((r) => r.id),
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
                negativePrompt: selected?.supportsNegative
                    ? values.negativePrompt || undefined
                    : undefined,
                count: Number(values.count),
                size: values.size ?? GENERATE_DEFAULT_SIZE,
                usePassport: values.usePassport ?? true,
                datasetId: values.datasetId || dataset.id,
                modelId: values.modelId || undefined,
            });
            syncAll();
            snackbarSuccess(t("pages.admin.personas.photos.generate.started"));
            onDone();
        } catch (error) {
            errorFormHandlerWithAlert({
                error,
                t,
                formValues: values,
                setError,
            });
        }
    };

    const targets =
        reserve && reserve.id !== dataset.id ? [dataset, reserve] : [dataset];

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

                        {!augment && selected?.supportsNegative && (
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

                        {/* Паспорт внешности */}
                        <Box>
                            <FieldControll<Values> name="usePassport">
                                {({ field }) => (
                                    <FormControlLabel
                                        control={
                                            <Switch
                                                checked={field.value !== false}
                                                onChange={(e) =>
                                                    field.onChange(
                                                        e.target.checked,
                                                    )
                                                }
                                            />
                                        }
                                        label={t(
                                            "pages.admin.personas.photos.generate.passport",
                                        )}
                                    />
                                )}
                            </FieldControll>
                            {(usePassport ?? true) && (
                                <StyledTypography
                                    variant="caption"
                                    color={
                                        passport
                                            ? "text.secondary"
                                            : "warning.main"
                                    }
                                    display="block"
                                    sx={{
                                        pl: 1,
                                        fontFamily: passport
                                            ? "monospace"
                                            : undefined,
                                    }}
                                >
                                    {passport
                                        ? t(
                                              "pages.admin.personas.photos.generate.passportHint",
                                              { prompt: passport },
                                          )
                                        : t(
                                              "pages.admin.personas.photos.generate.passportEmpty",
                                          )}
                                </StyledTypography>
                            )}
                        </Box>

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

                        {/* Размер — у «Дополнить» как у первого фото */}
                        <Box display={augment ? "none" : undefined}>
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                                fontWeight={600}
                                display="block"
                                mb={0.75}
                            >
                                {t("pages.admin.personas.photos.generate.size")}
                            </StyledTypography>
                            <FieldControll<Values> name="size">
                                {({ field }) => (
                                    <ToggleButtonGroup
                                        exclusive
                                        fullWidth
                                        color="primary"
                                        value={
                                            field.value ?? GENERATE_DEFAULT_SIZE
                                        }
                                        onChange={(_, v) =>
                                            v && field.onChange(v)
                                        }
                                        sx={{
                                            "& .MuiToggleButton-root": {
                                                flexDirection: "column",
                                                gap: 0.25,
                                                py: 1,
                                                textTransform: "none",
                                                fontWeight: 600,
                                            },
                                        }}
                                    >
                                        {GENERATE_SIZE_KEYS.map((s) => (
                                            <ToggleButton key={s} value={s}>
                                                {SIZE_ICON[s]}
                                                {t(
                                                    `pages.admin.personas.photos.generate.sizes.${s}`,
                                                )}
                                                <StyledTypography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {GENERATE_SIZES[s].width}×
                                                    {GENERATE_SIZES[s].height}
                                                </StyledTypography>
                                            </ToggleButton>
                                        ))}
                                    </ToggleButtonGroup>
                                )}
                            </FieldControll>
                        </Box>

                        {targets.length > 1 && (
                            <FormSelect<Values>
                                name="datasetId"
                                label="pages.admin.personas.photos.generate.target"
                                options={targets.map((d) => ({
                                    value: d.id,
                                    label: nameOf(d),
                                }))}
                            />
                        )}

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
                            models.length > 1 && (
                                <FormSelect<Values>
                                    name="modelId"
                                    label="pages.admin.personas.photos.generate.model"
                                    disabled={modelsLoading}
                                    options={models.map((m) => ({
                                        value: m.id,
                                        label: <AiModelOption model={m} />,
                                    }))}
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
                        {selected && <AiModelBrief model={selected} />}

                        {estimate && (
                            <Box
                                sx={(theme) => ({
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                    px: 1.5,
                                    py: 1,
                                    borderRadius: 2,
                                    color: "info.main",
                                    bgcolor: alpha(
                                        theme.palette.info.main,
                                        0.08,
                                    ),
                                })}
                            >
                                <ScheduleIcon fontSize="small" />
                                <StyledTypography variant="body2">
                                    {t(
                                        "pages.admin.personas.photos.generate.estimate",
                                        { time: estimate },
                                    )}
                                </StyledTypography>
                            </Box>
                        )}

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
                                disabled={noModels || modelsLoading}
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
