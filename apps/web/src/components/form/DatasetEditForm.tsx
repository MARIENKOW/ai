"use client";

import { useState } from "react";
import { Box } from "@mui/material";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import { HTTP_STATUSES } from "@myorg/shared/http";
import {
    UpdatePersonaDatasetDtoInput,
    UpdatePersonaDatasetDtoOutput,
    UpdatePersonaDatasetSchema,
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
    updateDataset,
    useDatasetCache,
} from "@/hooks/tanstack/useDatasetMutations";

const isConflict = (error: unknown) =>
    !!isApiErrorResponse(error) &&
    (error as { status: number }).status === HTTP_STATUSES.Conflict.status;

interface Props {
    personaId: string;
    dataset: PersonaDatasetDto;
    onClose: () => void;
}

/** Имя и заметка набора — как PersonaUpdateForm (409 → «Загрузить свежие данные») */
export default function DatasetEditForm({
    personaId,
    dataset,
    onClose,
}: Props) {
    const t = useTranslations();
    const { syncDetail, syncList } = useDatasetCache(personaId);
    const [conflict, setConflict] = useState(false);

    const form = useForm<
        UpdatePersonaDatasetDtoInput,
        UpdatePersonaDatasetDtoOutput
    >({
        resolver: zodResolver(UpdatePersonaDatasetSchema),
        defaultValues: {
            name: dataset.name,
            note: dataset.note ?? "",
            updatedAt: dataset.updatedAt,
        },
    });

    const handleSubmit: CustomSubmitHandler<
        UpdatePersonaDatasetDtoInput,
        UpdatePersonaDatasetDtoOutput
    > = async (values, { setError }) => {
        setConflict(false);
        try {
            await updateDataset(personaId, dataset.id, values);
            snackbarSuccess(
                t("pages.admin.personas.photos.feedback.setRenamed"),
            );
            syncDetail(dataset.id);
            syncList();
            onClose();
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
        syncDetail(dataset.id);
        syncList();
        onClose();
    };

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: "pages.admin.personas.photos.save",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<
                    UpdatePersonaDatasetDtoInput,
                    UpdatePersonaDatasetDtoOutput
                >
                    onSubmit={handleSubmit}
                    form={form}
                >
                    <Box display="flex" flexDirection="column" gap={2}>
                        <FormTextField<UpdatePersonaDatasetDtoInput>
                            name="name"
                            label="pages.admin.personas.photos.setName"
                            autoComplete="off"
                            autoFocus
                        />
                        <FormTextField<UpdatePersonaDatasetDtoInput>
                            name="note"
                            label="pages.admin.personas.photos.setNote"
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
                                onClick={onClose}
                            >
                                {t("common.cancel")}
                            </StyledButton>
                            <StyledButton
                                fullWidth
                                type="submit"
                                variant="contained"
                                disabled={!form.formState.isDirty}
                                loading={form.formState.isSubmitting}
                            >
                                {t("pages.admin.personas.photos.save")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
