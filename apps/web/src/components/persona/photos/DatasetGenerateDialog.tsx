"use client";

import { DialogContent, DialogTitle } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { Box } from "@mui/material";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import { StyledDialog } from "@/components/ui/StyledDialog";
import LoadingElement from "@/components/feedback/LoadingElement";
import DatasetGenerateForm from "@/components/form/DatasetGenerateForm";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";

interface Props {
    personaId: string;
    open: boolean;
    dataset: PersonaDatasetDto;
    reserve?: PersonaDatasetDto;
    /** Начальный промпт («Сгенерировать по описанию») */
    initialPrompt?: string;
    onClose: () => void;
}

/** Окно «Сгенерировать»; форма монтируется, когда список моделей загружен */
export function DatasetGenerateDialog({
    personaId,
    open,
    dataset,
    reserve,
    initialPrompt,
    onClose,
}: Props) {
    const t = useTranslations();
    const models = useAvailableAiModels(["TEXT_TO_IMAGE"]);

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle sx={{ pb: 1 }}>
                <Box display="flex" alignItems="center" gap={1}>
                    <AutoAwesomeIcon color="primary" />
                    {t("pages.admin.personas.photos.generate.title")}
                </Box>
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                {open && !models.isPending ? (
                    <DatasetGenerateForm
                        personaId={personaId}
                        dataset={dataset}
                        reserve={reserve}
                        initialPrompt={initialPrompt}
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
