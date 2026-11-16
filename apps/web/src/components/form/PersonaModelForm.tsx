"use client";

import { useState } from "react";
import { Box, ToggleButton, ToggleButtonGroup } from "@mui/material";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import MovieOutlinedIcon from "@mui/icons-material/MovieOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import {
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
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledAlert } from "@/components/ui/StyledAlert";
import { StyledTypography } from "@/components/ui/StyledTypography";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FieldControll from "@/components/wrappers/form/FieldControll";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormSelect from "@/components/features/form/fields/controlled/FormSelect";
import FormAlert from "@/components/features/form/FormAlert";
import { AiModelStatusChip } from "@/components/aiModels/AiModelStatusChip";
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
    OTHER: <AutoAwesomeOutlinedIcon />,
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
    const router = useRouter();
    const { sync } = usePersonaModelCache(personaId);
    const { data: available, isPending: basesLoading } =
        useAvailableAiModels("LORA_TRAINING");
    const { data: datasets } = useDatasets(personaId);
    const [conflict, setConflict] = useState(false);
    const editing = !!model;

    const bases = available?.models ?? [];
    const form = useForm<Values>({
        resolver: zodResolver(
            editing ? UpdatePersonaModelSchema : CreatePersonaModelSchema,
        ) as never,
        defaultValues: {
            name: model?.name ?? "",
            note: model?.note ?? "",
            purpose: model?.purpose ?? "PHOTO",
            baseModelId:
                model?.baseModel.id ?? available?.defaults.LORA_TRAINING ?? "",
            datasetId: model?.dataset?.id ?? datasets?.[0]?.id ?? null,
            updatedAt: model?.updatedAt,
        },
    });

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
                    datasetId: values.datasetId ?? null,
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
                    datasetId: values.datasetId ?? null,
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

    // При правке базовая модель только показывается: может быть уже недоступной
    const baseOptions = editing
        ? [{ value: model.baseModel.id, label: model.baseModel.name }]
        : bases.map((m) => ({
              value: m.id,
              label: (
                  <Box display="flex" alignItems="center" gap={1} width="100%">
                      <Box flex={1} minWidth={0}>
                          <StyledTypography
                              variant="body2"
                              fontWeight={600}
                              noWrap
                          >
                              {m.name}
                          </StyledTypography>
                          {m.resources.vramGb !== null && (
                              <StyledTypography
                                  variant="caption"
                                  color="text.secondary"
                              >
                                  {t("pages.admin.aiModels.resources.vram", {
                                      value: m.resources.vramGb,
                                  })}
                              </StyledTypography>
                          )}
                      </Box>
                      <AiModelStatusChip status={m.status} />
                  </Box>
              ),
          }));

    const noBases = !editing && !basesLoading && bases.length === 0;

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
                                    admin?.role === "SUPERADMIN" ? (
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
                                    "pages.admin.personas.modelsTab.form.noBaseModels",
                                )}
                            </StyledAlert>
                        ) : (
                            <FormSelect<Values>
                                name="baseModelId"
                                label="pages.admin.personas.modelsTab.form.baseModel"
                                options={baseOptions}
                                disabled={editing || basesLoading}
                                helperText={
                                    editing ? (
                                        <Box
                                            component="span"
                                            display="inline-flex"
                                            alignItems="center"
                                            gap={0.5}
                                        >
                                            <LockOutlinedIcon
                                                sx={{ fontSize: 14 }}
                                            />
                                            {t(
                                                "pages.admin.personas.modelsTab.form.baseModelLocked",
                                            )}
                                        </Box>
                                    ) : undefined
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

                        <FormSelect<Values>
                            name="datasetId"
                            label="pages.admin.personas.modelsTab.form.dataset"
                            emptyOption={t(
                                "pages.admin.personas.modelsTab.form.noDataset",
                            )}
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
                                disabled={noBases}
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
