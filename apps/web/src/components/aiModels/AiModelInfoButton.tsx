"use client";

import { useState } from "react";
import { DialogContent, DialogTitle } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslations } from "next-intl";
import { AiModelDto } from "@myorg/shared/dto";
import { AiModelBrief } from "@/components/aiModels/AiModelBrief";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";

/** ⓘ у выбранной модели: описание модели — в окне, чтобы не загромождать форму */
export function AiModelInfoButton({ model }: { model: AiModelDto }) {
    const t = useTranslations();
    const [open, setOpen] = useState(false);
    return (
        <>
            <StyledTooltip title={t("pages.admin.aiModels.aboutModel")}>
                <StyledIconButton size="small" onClick={() => setOpen(true)}>
                    <InfoOutlinedIcon fontSize="small" />
                </StyledIconButton>
            </StyledTooltip>
            <StyledDialog
                open={open}
                onClose={() => setOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle sx={{ pb: 1 }}>{model.name}</DialogTitle>
                <DialogContent>
                    <AiModelBrief model={model} />
                </DialogContent>
            </StyledDialog>
        </>
    );
}
