"use client";

import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { PersonaDto } from "@myorg/shared/dto";
import { HTTP_STATUSES } from "@myorg/shared/http";
import {
    UpdatePersonaDtoInput,
    UpdatePersonaDtoOutput,
    UpdatePersonaSchema,
} from "@myorg/shared/form";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledAlert } from "@/components/ui/StyledAlert";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormAlert from "@/components/features/form/FormAlert";
import useForm from "@/hooks/useForm";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import { isApiErrorResponse } from "@/helpers/error/error.type.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import {
    updatePersona,
    usePersonaListCache,
} from "@/hooks/tanstack/usePersonaMutations";

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

const toValues = (p: PersonaDto): UpdatePersonaDtoInput => ({
    name: p.name,
    note: p.note ?? "",
    updatedAt: p.updatedAt,
});

/**
 * Имя и заметка. updatedAt берётся из свежих данных персоны: если её успели изменить
 * (другое окно, SUPERADMIN, смена аватара в другом месте) — API вернёт 409.
 */
export default function PersonaUpdateForm({
    persona,
}: {
    persona: PersonaDto;
}) {
    const t = useTranslations();
    const { update, syncDetail } = usePersonaListCache();
    const [conflict, setConflict] = useState(false);

    const form = useForm<UpdatePersonaDtoInput, UpdatePersonaDtoOutput>({
        resolver: zodResolver(UpdatePersonaSchema),
        defaultValues: toValues(persona),
    });
    const { isDirty, isSubmitting } = form.formState;

    // Свежие данные пришли (смена аватара, перезагрузка): обновляем updatedAt,
    // а введённый, но не сохранённый текст не трогаем
    useEffect(() => {
        if (isDirty) {
            form.setValue("updatedAt", persona.updatedAt);
        } else {
            form.reset(toValues(persona));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [persona.updatedAt]);

    const handleSubmit: CustomSubmitHandler<
        UpdatePersonaDtoInput,
        UpdatePersonaDtoOutput
    > = async (values, { setError }) => {
        setConflict(false);
        try {
            const updated = await updatePersona(persona.id, values);
            update(updated);
            form.reset(toValues(updated));
            snackbarSuccess(t("pages.admin.personas.page.saved"));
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

    const reload = async () => {
        await syncDetail(persona.id);
        setConflict(false);
        form.reset(); // следующий рендер подставит свежие значения через эффект
    };

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: "pages.admin.personas.page.save",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<UpdatePersonaDtoInput, UpdatePersonaDtoOutput>
                    onSubmit={handleSubmit}
                    form={form}
                >
                    <Box display="flex" flexDirection="column" gap={2}>
                        <FormTextField<UpdatePersonaDtoInput>
                            name="name"
                            label="pages.admin.personas.form.name"
                            autoComplete="off"
                        />
                        <FormTextField<UpdatePersonaDtoInput>
                            name="note"
                            label="pages.admin.personas.form.note"
                            multiline
                            minRows={3}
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
                        <Box display="flex" justifyContent="flex-end">
                            <StyledButton
                                type="submit"
                                variant="contained"
                                startIcon={<SaveOutlinedIcon />}
                                disabled={!isDirty}
                                loading={isSubmitting}
                            >
                                {t("pages.admin.personas.page.save")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
