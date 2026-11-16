"use client";

import { DialogContent, DialogTitle } from "@mui/material";
import { useTranslations } from "next-intl";
import { baseCapabilitiesFor, PersonaModelDto } from "@myorg/shared/dto";
import { StyledDialog } from "@/components/ui/StyledDialog";
import LoadingElement from "@/components/feedback/LoadingElement";
import PersonaModelForm from "@/components/form/PersonaModelForm";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { useDatasets } from "@/hooks/tanstack/useDatasets";

interface Props {
    personaId: string;
    open: boolean;
    /** Есть — правка, нет — создание */
    model?: PersonaModelDto;
    onClose: () => void;
}

/** Окно создания/правки модели; форма монтируется, когда списки уже загружены */
export function PersonaModelDialog({ personaId, open, model, onClose }: Props) {
    const t = useTranslations();
    // Предзагрузка списка для назначения модели (по умолчанию — фото)
    const bases = useAvailableAiModels(
        baseCapabilitiesFor(model?.purpose ?? "PHOTO"),
    );
    const datasets = useDatasets(personaId);
    const ready = !bases.isPending && !datasets.isPending;

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle sx={{ pb: 1 }}>
                {t(
                    model
                        ? "pages.admin.personas.modelsTab.edit"
                        : "pages.admin.personas.modelsTab.create",
                )}
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                {open && ready ? (
                    <PersonaModelForm
                        key={model?.id ?? "new"}
                        personaId={personaId}
                        model={model}
                        onDone={onClose}
                        onCancel={onClose}
                    />
                ) : (
                    <LoadingElement />
                )}
            </DialogContent>
        </StyledDialog>
    );
}
