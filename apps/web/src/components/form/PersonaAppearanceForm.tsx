"use client";

import { useEffect, useState } from "react";
import { Box, FormControlLabel, Grid, Switch } from "@mui/material";
import { alpha } from "@mui/material/styles";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import { useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { PersonaDto } from "@myorg/shared/dto";
import { HTTP_STATUSES } from "@myorg/shared/http";
import {
    APPEARANCE_OPTIONS,
    AppearanceOptionKey,
    AppearanceSchema,
    UpdatePersonaAppearanceDtoInput,
    UpdatePersonaAppearanceDtoOutput,
    UpdatePersonaAppearanceSchema,
} from "@myorg/shared/form";
import { MessageKeyType } from "@myorg/shared/i18n";
import { buildAppearancePrompt } from "@myorg/shared/utils";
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
import { CopyToClipboard } from "@/components/features/CopyToClipboard";
import useForm from "@/hooks/useForm";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import {
    updatePersonaAppearance,
    usePersonaListCache,
} from "@/hooks/tanstack/usePersonaMutations";

type Values = UpdatePersonaAppearanceDtoInput;

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

/** Порядок полей-списков в форме */
const SELECTS: AppearanceOptionKey[] = [
    "gender",
    "look",
    "hairColor",
    "hairLength",
    "hairType",
    "eyeColor",
    "skinTone",
    "body",
];

const toValues = (p: PersonaDto): Values => ({
    appearance: {
        ...p.appearance,
        // Число → строка для поля ввода
        age: p.appearance?.age !== undefined ? String(p.appearance.age) : "",
    },
    updatedAt: p.updatedAt,
});

/**
 * Паспорт внешности: постоянные черты персоны + живой предпросмотр куска промпта.
 * updatedAt — из свежих данных персоны (как в PersonaUpdateForm): одновременная правка → 409.
 */
export default function PersonaAppearanceForm({
    persona,
}: {
    persona: PersonaDto;
}) {
    const t = useTranslations();
    const { update, syncDetail } = usePersonaListCache();
    const [conflict, setConflict] = useState(false);

    const form = useForm<Values, UpdatePersonaAppearanceDtoOutput>({
        resolver: zodResolver(UpdatePersonaAppearanceSchema),
        defaultValues: toValues(persona),
    });
    const { isDirty, isSubmitting } = form.formState;

    // Свежие данные (сохранили имя, сменили аватар) — обновляем updatedAt, ввод не трогаем
    useEffect(() => {
        if (isDirty) form.setValue("updatedAt", persona.updatedAt);
        else form.reset(toValues(persona));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [persona.updatedAt]);

    const values = useWatch({ control: form.control, name: "appearance" });
    // Предпросмотр по тем полям, что уже валидны (неверный возраст просто не попадёт)
    const parsed = AppearanceSchema.safeParse(values);
    const preview = buildAppearancePrompt(
        parsed.success ? parsed.data : ({ ...values, age: undefined } as never),
    );
    const custom = !!values?.customPrompt?.trim();

    const handleSubmit: CustomSubmitHandler<
        Values,
        UpdatePersonaAppearanceDtoOutput
    > = async (data, { setError }) => {
        setConflict(false);
        try {
            const updated = await updatePersonaAppearance(persona.id, data);
            update(updated);
            form.reset(toValues(updated));
            snackbarSuccess(t("pages.admin.personas.appearance.saved"));
        } catch (error) {
            if (isConflict(error)) {
                setConflict(true);
                return;
            }
            errorFormHandlerWithAlert({
                error,
                t,
                formValues: form.getValues(),
                setError,
            });
        }
    };

    const reload = async () => {
        await syncDetail(persona.id);
        setConflict(false);
        form.reset();
    };

    const label = (key: string) =>
        `pages.admin.personas.appearance.fields.${key}` as MessageKeyType;

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: "pages.admin.personas.appearance.save",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<Values, UpdatePersonaAppearanceDtoOutput>
                    onSubmit={handleSubmit}
                    form={form}
                >
                    <Box display="flex" flexDirection="column" gap={2}>
                        <Grid
                            container
                            spacing={1.5}
                            columns={{ xs: 1, sm: 2, lg: 4 }}
                        >
                            <Grid size={1}>
                                <FormTextField<Values>
                                    name="appearance.age"
                                    label={label("age")}
                                    type="number"
                                    fullWidth
                                    size="small"
                                    slotProps={{
                                        htmlInput: { min: 18, max: 80 },
                                    }}
                                />
                            </Grid>
                            {SELECTS.map((key) => (
                                <Grid size={1} key={key}>
                                    <FormSelect<Values>
                                        name={`appearance.${key}`}
                                        label={label(key)}
                                        size="small"
                                        fullWidth
                                        emptyOption={t(
                                            "pages.admin.personas.appearance.empty",
                                        )}
                                        options={APPEARANCE_OPTIONS[key].map(
                                            (value) => ({
                                                value,
                                                label: t(
                                                    `pages.admin.personas.appearance.options.${key}.${value}` as MessageKeyType,
                                                ),
                                            }),
                                        )}
                                    />
                                </Grid>
                            ))}
                            <Grid size={1} display="flex" alignItems="center">
                                <FieldControll<Values> name="appearance.freckles">
                                    {({ field }) => (
                                        <FormControlLabel
                                            control={
                                                <Switch
                                                    checked={!!field.value}
                                                    onChange={(_, v) =>
                                                        field.onChange(v)
                                                    }
                                                />
                                            }
                                            label={t(label("freckles"))}
                                        />
                                    )}
                                </FieldControll>
                            </Grid>
                        </Grid>

                        <Grid
                            container
                            spacing={1.5}
                            columns={{ xs: 1, md: 2 }}
                        >
                            <Grid size={1}>
                                <FormTextField<Values>
                                    name="appearance.marks"
                                    label={label("marks")}
                                    helperText={t(label("marksHint"))}
                                    fullWidth
                                    size="small"
                                />
                            </Grid>
                            <Grid size={1}>
                                <FormTextField<Values>
                                    name="appearance.style"
                                    label={label("style")}
                                    helperText={t(label("styleHint"))}
                                    fullWidth
                                    size="small"
                                />
                            </Grid>
                        </Grid>
                        <FormTextField<Values>
                            name="appearance.extra"
                            label={label("extra")}
                            fullWidth
                            size="small"
                        />

                        {/* Предпросмотр: так паспорт попадёт в промпт */}
                        <Box
                            sx={(theme) => ({
                                p: 1.5,
                                borderRadius: 2,
                                border: "1px dashed",
                                borderColor: alpha(
                                    theme.palette.primary.main,
                                    0.4,
                                ),
                                bgcolor: alpha(
                                    theme.palette.primary.main,
                                    0.04,
                                ),
                            })}
                        >
                            <Box
                                display="flex"
                                alignItems="center"
                                gap={1}
                                mb={0.75}
                            >
                                <AutoFixHighOutlinedIcon
                                    sx={{ fontSize: 18, color: "primary.main" }}
                                />
                                <StyledTypography
                                    variant="caption"
                                    fontWeight={700}
                                    flex={1}
                                >
                                    {t(
                                        "pages.admin.personas.appearance.preview",
                                    )}
                                </StyledTypography>
                                {preview && (
                                    <CopyToClipboard
                                        value={preview}
                                        successMessage={t(
                                            "pages.admin.personas.appearance.copied",
                                        )}
                                    />
                                )}
                            </Box>
                            <StyledTypography
                                variant="body2"
                                sx={{
                                    fontFamily: "monospace",
                                    color: preview
                                        ? "text.primary"
                                        : "text.disabled",
                                    wordBreak: "break-word",
                                }}
                            >
                                {preview ||
                                    t(
                                        "pages.admin.personas.appearance.previewEmpty",
                                    )}
                            </StyledTypography>
                        </Box>

                        <FormTextField<Values>
                            name="appearance.customPrompt"
                            label={label("customPrompt")}
                            helperText={t(label("customPromptHint"))}
                            multiline
                            minRows={custom ? 3 : 1}
                            fullWidth
                            size="small"
                            slotProps={{
                                input: { sx: { fontFamily: "monospace" } },
                            }}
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
                        <Box display="flex" justifyContent="flex-end">
                            <StyledButton
                                type="submit"
                                variant="contained"
                                startIcon={<SaveOutlinedIcon />}
                                disabled={!isDirty}
                                loading={isSubmitting}
                            >
                                {t("pages.admin.personas.appearance.save")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
