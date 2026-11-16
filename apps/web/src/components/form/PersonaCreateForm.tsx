"use client";

import { Box } from "@mui/material";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { PersonaDto } from "@myorg/shared/dto";
import {
    CreatePersonaDtoInput,
    CreatePersonaDtoOutput,
    CreatePersonaSchema,
} from "@myorg/shared/form";
import { StyledButton } from "@/components/ui/StyledButton";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import SubmitButton from "@/components/features/form/SubmitButton";
import FormAlert from "@/components/features/form/FormAlert";
import useForm from "@/hooks/useForm";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import {
    createPersona,
    usePersonaListCache,
} from "@/hooks/tanstack/usePersonaMutations";

interface Props {
    onCancel: () => void;
    onCreated?: (persona: PersonaDto) => void;
}

/** Создание персоны — по образцу AdminInvitationCreateForm */
export default function PersonaCreateForm({ onCancel, onCreated }: Props) {
    const t = useTranslations();
    const { sync } = usePersonaListCache();

    const form = useForm<CreatePersonaDtoInput, CreatePersonaDtoOutput>({
        resolver: zodResolver(CreatePersonaSchema),
        defaultValues: { name: "", note: "" },
    });

    const handleSubmit: CustomSubmitHandler<
        CreatePersonaDtoInput,
        CreatePersonaDtoOutput
    > = async (values, { setError }) => {
        try {
            const persona = await createPersona(values);
            snackbarSuccess(
                t("pages.admin.personas.feedback.created", {
                    name: persona.name,
                }),
            );
            sync();
            form.reset();
            onCancel();
            onCreated?.(persona);
        } catch (error) {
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
                    text: "pages.admin.personas.actions.create",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<CreatePersonaDtoInput, CreatePersonaDtoOutput>
                    onSubmit={handleSubmit}
                    form={form}
                >
                    <Box display="flex" flexDirection="column" gap={2}>
                        <FormTextField<CreatePersonaDtoInput>
                            name="name"
                            label="pages.admin.personas.form.name"
                            autoComplete="off"
                            autoFocus
                        />
                        <FormTextField<CreatePersonaDtoInput>
                            name="note"
                            label="pages.admin.personas.form.note"
                            multiline
                            helperText={t("form.optional")}
                            rows={3}
                        />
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
                            <SubmitButton />
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
