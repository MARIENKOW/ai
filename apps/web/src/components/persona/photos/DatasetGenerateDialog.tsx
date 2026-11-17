"use client";

import { DialogContent, DialogTitle } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { Box } from "@mui/material";
import { useTranslations } from "next-intl";
import { DatasetImageDto, PersonaDatasetDto } from "@myorg/shared/dto";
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
    /** «Дополнить»: выбранные фото-референсы (иначе — обычное «Сгенерировать») */
    references?: DatasetImageDto[];
    onClose: () => void;
}

/** Окно «Сгенерировать»; форма монтируется, когда список моделей загружен */
export function DatasetGenerateDialog({
    personaId,
    open,
    dataset,
    reserve,
    initialPrompt,
    references,
    onClose,
}: Props) {
    const t = useTranslations();
    const augment = (references?.length ?? 0) > 0;
    const models = useAvailableAiModels([
        augment ? "IMAGE_EDIT" : "TEXT_TO_IMAGE",
    ]);

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle sx={{ pb: 1 }}>
                <Box display="flex" alignItems="center" gap={1}>
                    {augment ? (
                        <AutoFixHighIcon color="primary" />
                    ) : (
                        <AutoAwesomeIcon color="primary" />
                    )}
                    {t(
                        augment
                            ? "pages.admin.personas.photos.augment.title"
                            : "pages.admin.personas.photos.generate.title",
                    )}
                </Box>
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                {open && !models.isPending ? (
                    <DatasetGenerateForm
                        personaId={personaId}
                        dataset={dataset}
                        reserve={reserve}
                        initialPrompt={initialPrompt}
                        references={references}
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
