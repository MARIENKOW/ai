"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import {
    Box,
    InputAdornment,
    ToggleButton,
    ToggleButtonGroup,
} from "@mui/material";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import MovieOutlinedIcon from "@mui/icons-material/MovieOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    baseCapabilitiesFor,
    MODEL_PURPOSES,
    ModelPurpose,
    PersonaModelDto,
} from "@myorg/shared/dto";
import { HTTP_STATUSES } from "@myorg/shared/http";
import {
    CreatePersonaModelDtoInput,
    CreatePersonaModelSchema,
    UpdatePersonaModelSchema,
} from "@myorg/shared/form";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { useRouter } from "@/i18n/navigation";
import { suggestTriggerWord } from "@myorg/shared/utils";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { personaTabHref } from "@/components/persona/PersonaTabs";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledAlert } from "@/components/ui/StyledAlert";
import { StyledTypography } from "@/components/ui/StyledTypography";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FieldControll from "@/components/wrappers/form/FieldControll";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormSelect, {
    FormSelectOption,
} from "@/components/features/form/fields/controlled/FormSelect";
import FormAlert from "@/components/features/form/FormAlert";
import {
    AiModelBrief,
    AiModelOption,
} from "@/components/aiModels/AiModelBrief";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";
import useForm from "@/hooks/useForm";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { useDatasets } from "@/hooks/tanstack/useDatasets";
import {
    createPersonaModel,
    updatePersonaModel,
    usePersonaModelCache,
} from "@/hooks/tanstack/usePersonaModels";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

export const PURPOSE_ICON: Record<ModelPurpose, React.ReactElement> = {
    PHOTO: <PhotoCameraOutlinedIcon />,
    VIDEO: <MovieOutlinedIcon />,
};

/** Общие поля создания и правки; updatedAt есть только при правке */
type Values = CreatePersonaModelDtoInput & { updatedAt?: string };

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

interface Props {
    personaId: string;
    /** Есть — правка, нет — создание */
    model?: PersonaModelDto;
    onDone: () => void;
    onCancel: () => void;
}

export default function PersonaModelForm({
    personaId,
    model,
    onDone,
    onCancel,
}: Props) {
    const t = useTranslations();
    const { admin } = useAdminAuth();
    const persona = useCurrentPersona();
    const router = useRouter();
    const { sync } = usePersonaModelCache(personaId);
    const { data: allDatasets } = useDatasets(personaId);
    // «Запас» не для обучения — в выборе набора его нет
    const datasets = allDatasets?.filter((d) => d.kind === "REGULAR");
    const [conflict, setConflict] = useState(false);
    const editing = !!model;

    const form = useForm<Values>({
        resolver: zodResolver(
            editing ? UpdatePersonaModelSchema : CreatePersonaModelSchema,
        ) as never,
        defaultValues: {
            name: model?.name ?? "",
            note: model?.note ?? "",
            purpose: model?.purpose ?? "PHOTO",
            triggerWord: model?.triggerWord || suggestTriggerWord(persona.name),
            baseModelId: model?.baseModel.id ?? "",
            datasetId: model?.dataset?.id ?? datasets?.[0]?.id,
            updatedAt: model?.updatedAt,
        },
    });

    // Список базовых моделей зависит от назначения: фото-LoRA — на фото-модели, видео — на видео
    const purpose: ModelPurpose =
        useWatch({ control: form.control, name: "purpose" }) ?? "PHOTO";
    const { data: available, isPending: basesLoading } = useAvailableAiModels(
        baseCapabilitiesFor(purpose),
    );
    const bases = available?.models ?? [];

    // Выбранная базовая модель не подходит под новое назначение (или ещё не выбрана) —
    // подставляем модель «по умолчанию для обучения», если подходит, иначе первую из списка
    useEffect(() => {
        if (!available) return;
        const current = form.getValues("baseModelId");
        if (current && available.models.some((m) => m.id === current)) return;
        if (
            editing &&
            current === model?.baseModel.id &&
            purpose === model?.purpose
        ) {
            return; // правка без смены назначения — текущую модель не трогаем, даже если недоступна
        }
        const preferred = available.defaults.LORA_TRAINING;
        const next = available.models.some((m) => m.id === preferred)
            ? preferred!
            : (available.models[0]?.id ?? "");
        form.setValue("baseModelId", next, {
            shouldDirty: true,
            shouldValidate: !!next,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [available, purpose]);

    const handleSubmit: CustomSubmitHandler<Values> = async (
        values,
        { setError },
    ) => {
        setConflict(false);
        try {
            if (model) {
                await updatePersonaModel(personaId, model.id, {
                    name: values.name,
                    note: values.note,
                    purpose: values.purpose,
                    baseModelId: values.baseModelId,
                    triggerWord: values.triggerWord,
                    // Набор удалён и новый не выбран — не трогаем
                    datasetId: values.datasetId || undefined,
                    updatedAt: values.updatedAt!,
                });
                snackbarSuccess(
                    t("pages.admin.personas.modelsTab.feedback.updated"),
                );
            } else {
                const created = await createPersonaModel(personaId, {
                    name: values.name,
                    note: values.note,
                    purpose: values.purpose ?? "PHOTO",
                    baseModelId: values.baseModelId,
                    datasetId: values.datasetId,
                    triggerWord: values.triggerWord,
                });
                snackbarSuccess(
                    t("pages.admin.personas.modelsTab.feedback.created", {
                        name: created.name,
                    }),
                );
            }
            sync();
            onDone();
        } catch (error) {
            if (isConflict(error)) {
                setConflict(true);
                return;
            }
            errorFormHandlerWithAlert({
                error,
                t,
                formValues: values,
                setError,
            });
        }
    };

    const reload = () => {
        sync();
        onCancel();
    };

    const baseOptions: FormSelectOption[] = bases.map((m) => ({
        value: m.id,
        label: <AiModelOption model={m} />,
    }));
    // При правке текущая модель могла стать недоступной — показываем её, но выбрать заново нельзя
    if (model && !bases.some((m) => m.id === model.baseModel.id)) {
        baseOptions.unshift({
            value: model.baseModel.id,
            label: <>{model.baseModel.name}</>,
            disabled: true,
        });
    }

    const noBases = !basesLoading && bases.length === 0;
    const baseModelId = useWatch({
        control: form.control,
        name: "baseModelId",
    });
    const selectedBase = bases.find((m) => m.id === baseModelId);
    // Наборов нет — создавать модель не из чего (при правке можно сохранить остальное)
    const noDatasets = !editing && (datasets?.length ?? 0) === 0;

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: editing
                        ? "pages.admin.personas.modelsTab.form.save"
                        : "pages.admin.personas.modelsTab.create",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<Values> onSubmit={handleSubmit} form={form}>
                    <Box display="flex" flexDirection="column" gap={2}>
                        <FormTextField<Values>
                            name="name"
                            label="pages.admin.personas.modelsTab.form.name"
                            autoComplete="off"
                            autoFocus={!editing}
                        />

                        <FormTextField<Values>
                            name="triggerWord"
                            label="pages.admin.personas.modelsTab.form.triggerWord"
                            autoComplete="off"
                            helperText={t(
                                "pages.admin.personas.modelsTab.form.triggerWordHint",
                            )}
                            slotProps={{
                                input: {
                                    sx: { fontFamily: "monospace" },
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <StyledTooltip
                                                title={t(
                                                    "pages.admin.personas.modelsTab.form.regenerate",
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

                        {/* Назначение — три плитки */}
                        <Box>
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                                fontWeight={600}
                                display="block"
                                mb={0.75}
                            >
                                {t(
                                    "pages.admin.personas.modelsTab.purpose.label",
                                )}
                            </StyledTypography>
                            <FieldControll<Values> name="purpose">
                                {({ field }) => (
                                    <ToggleButtonGroup
                                        exclusive
                                        fullWidth
                                        color="primary"
                                        value={field.value ?? "PHOTO"}
                                        onChange={(_, v) =>
                                            v && field.onChange(v)
                                        }
                                        sx={{
                                            "& .MuiToggleButton-root": {
                                                flexDirection: "column",
                                                gap: 0.5,
                                                py: 1.25,
                                                textTransform: "none",
                                                fontWeight: 600,
                                            },
                                        }}
                                    >
                                        {MODEL_PURPOSES.map((p) => (
                                            <ToggleButton key={p} value={p}>
                                                {PURPOSE_ICON[p]}
                                                {t(
                                                    `pages.admin.personas.modelsTab.purpose.${p}`,
                                                )}
                                            </ToggleButton>
                                        ))}
                                    </ToggleButtonGroup>
                                )}
                            </FieldControll>
                        </Box>

                        {noBases ? (
                            <StyledAlert
                                severity="warning"
                                action={
                                    admin?.role === "SUPERADMIN" &&
                                    purpose === "PHOTO" ? (
                                        <StyledButton
                                            onClick={() =>
                                                router.push(
                                                    FULL_PATH_ROUTE.admin
                                                        .aiModels.path,
                                                )
                                            }
                                            color="inherit"
                                            size="small"
                                        >
                                            {t(
                                                "pages.admin.personas.modelsTab.form.openRegistry",
                                            )}
                                        </StyledButton>
                                    ) : undefined
                                }
                            >
                                {t(
                                    `pages.admin.personas.modelsTab.form.noBaseModels.${purpose}`,
                                )}
                            </StyledAlert>
                        ) : (
                            <FormSelect<Values>
                                name="baseModelId"
                                label="pages.admin.personas.modelsTab.form.baseModel"
                                options={baseOptions}
                                disabled={basesLoading}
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
                                            "pages.admin.personas.modelsTab.form.baseModelHint",
                                        )}
                                    </Box>
                                }
                                slotProps={{
                                    select: {
                                        renderValue: (v) =>
                                            bases.find((m) => m.id === v)
                                                ?.name ??
                                            model?.baseModel.name ??
                                            String(v),
                                    },
                                }}
                            />
                        )}

                        {selectedBase && <AiModelBrief model={selectedBase} />}

                        {noDatasets ? (
                            <StyledAlert
                                severity="info"
                                action={
                                    <StyledButton
                                        color="inherit"
                                        size="small"
                                        onClick={() => {
                                            onCancel();
                                            router.push(
                                                personaTabHref(
                                                    personaId,
                                                    "photos",
                                                ),
                                            );
                                        }}
                                    >
                                        {t(
                                            "pages.admin.personas.modelsTab.form.openPhotos",
                                        )}
                                    </StyledButton>
                                }
                            >
                                {t(
                                    "pages.admin.personas.modelsTab.form.noDatasets",
                                )}
                            </StyledAlert>
                        ) : (
                            <FormSelect<Values>
                                name="datasetId"
                                label="pages.admin.personas.modelsTab.form.dataset"
                                options={(datasets ?? []).map((d) => ({
                                    value: d.id,
                                    label: t(
                                        "pages.admin.personas.modelsTab.card.photos",
                                        {
                                            name: d.name,
                                            count: d.imageCount,
                                        },
                                    ),
                                }))}
                            />
                        )}

                        <FormTextField<Values>
                            name="note"
                            label="pages.admin.personas.modelsTab.form.note"
                            multiline
                            minRows={2}
                            helperText={t("form.optional")}
                        />

                        <FormAlert />
                        {conflict && (
                            <StyledAlert
                                severity="warning"
                                action={
                                    <StyledButton
                                        color="inherit"
                                        size="small"
                                        onClick={reload}
                                    >
                                        {t("pages.admin.personas.page.reload")}
                                    </StyledButton>
                                }
                            >
                                {t("pages.admin.personas.page.conflict")}
                            </StyledAlert>
                        )}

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
                                disabled={noBases || noDatasets}
                                loading={form.formState.isSubmitting}
                            >
                                {t(
                                    editing
                                        ? "pages.admin.personas.modelsTab.form.save"
                                        : "pages.admin.personas.modelsTab.create",
                                )}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
