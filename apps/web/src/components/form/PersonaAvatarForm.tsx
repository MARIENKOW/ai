"use client";

import { useEffect } from "react";
import { useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    AvatarAdminInput,
    AvatarAdminOutput,
    AvatarAdminSchema,
} from "@myorg/shared/form";
import { PersonaDto } from "@myorg/shared/dto";
import { errorFormHandler } from "@/helpers/error/error.handler.helper";
import { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import FormProvider from "@/components/wrappers/form/FormProvider";
import FormAvatarUpload from "@/components/features/form/fields/controlled/FormAvatarUpload/FormAvatarUpload";
import useForm from "@/hooks/useForm";
import { useChangePersonaAvatar } from "@/hooks/tanstack/usePersonaMutations";

/** Аватар персоны — как AdminAvatarForm: выбрал файл → обрезка → сразу отправка */
export default function PersonaAvatarForm({
    persona,
}: {
    persona: PersonaDto;
}) {
    const t = useTranslations();
    const { changeAvatar, onChanged, deleteAvatar } = useChangePersonaAvatar(
        persona.id,
    );
    const form = useForm<AvatarAdminInput>({
        resolver: zodResolver(AvatarAdminSchema),
    });

    const image = useWatch<AvatarAdminInput>({
        name: "image",
        control: form.control,
    });

    const onSubmit: CustomSubmitHandler<AvatarAdminOutput> = async (
        formValues,
        { setError },
    ) => {
        try {
            await changeAvatar(formValues.image);
            await onChanged();
        } catch (error) {
            errorFormHandler({ error, setError, t, formValues });
        }
    };

    useEffect(() => {
        if (!image) return;
        const submitFn = form.handleSubmit((data, event) =>
            onSubmit(data, form, event),
        );
        submitFn();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [image]);

    return (
        <FormProvider<AvatarAdminInput> form={form}>
            <FormAvatarUpload<AvatarAdminInput>
                urlPreview={persona.avatar?.url}
                isSubmitting={form.formState.isSubmitting}
                onDelete={deleteAvatar}
                sx={{ width: 160, height: 160 }}
                name="image"
            />
        </FormProvider>
    );
}
