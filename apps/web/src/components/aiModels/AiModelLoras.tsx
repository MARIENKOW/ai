"use client";

import { useState } from "react";
import { Box, Link, ListItemIcon } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { useTranslations } from "next-intl";
import { AiModelDto, ModelLoraDto } from "@myorg/shared/dto";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { LoraTriggers } from "@/components/aiModels/LoraTriggers";
import { ModelLoraDialog } from "@/components/aiModels/ModelLoraDialog";
import { useConfirm } from "@/hooks/useConfirm";
import {
    useDeleteModelLora,
    useModelLoras,
} from "@/hooks/tanstack/useAiModels";

interface Props {
    model: AiModelDto;
    /** Модели того же семейства — им тоже подходят эти LoRA */
    family: AiModelDto[];
}

/**
 * Раздел «LoRA» на странице модели (SUPERADMIN): загруженные LoRA семейства — название,
 * файл, сила, триггер-слова, есть ли файл в ComfyUI; «Добавить», «Изменить», «Удалить»
 */
export function AiModelLoras({ model, family }: Props) {
    const t = useTranslations();
    const loras = useModelLoras(model.id, model.loraFamily);
    // undefined — окно закрыто, null — добавление, LoRA — правка
    const [dialog, setDialog] = useState<ModelLoraDto | null | undefined>(
        undefined,
    );

    return (
        <Box display="flex" flexDirection="column" gap={1.5}>
            <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap={1}
            >
                <StyledTypography variant="h6" fontWeight={700}>
                    {t("pages.admin.aiModels.loras.title")}
                    {loras.data ? ` · ${loras.data.length}` : ""}
                </StyledTypography>
                <StyledButton
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setDialog(null)}
                >
                    {t("pages.admin.aiModels.loras.add")}
                </StyledButton>
            </Box>
            <StyledTypography variant="body2" color="text.secondary">
                {t("pages.admin.aiModels.loras.hint", {
                    family: family.map((m) => m.name).join(", "),
                })}
            </StyledTypography>

            <ModelLoraDialog
                modelId={model.id}
                family={model.loraFamily}
                open={dialog !== undefined}
                lora={dialog ?? undefined}
                taken={loras.data?.map((l) => l.file) ?? []}
                onClose={() => setDialog(undefined)}
            />

            {loras.error && !loras.data ? (
                <ErrorHandlerElement
                    error={loras.error}
                    reset={() => loras.refetch()}
                />
            ) : !loras.data ? (
                <LoadingElement />
            ) : loras.data.length === 0 ? (
                <StyledTypography variant="body2" color="text.secondary">
                    {t("pages.admin.aiModels.loras.empty")}
                </StyledTypography>
            ) : (
                loras.data.map((lora) => (
                    <ModelLoraRow
                        key={lora.id}
                        model={model}
                        lora={lora}
                        onEdit={() => setDialog(lora)}
                    />
                ))
            )}
        </Box>
    );
}

function ModelLoraRow({
    model,
    lora,
    onEdit,
}: {
    model: AiModelDto;
    lora: ModelLoraDto;
    onEdit: () => void;
}) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const remove = useDeleteModelLora(model.id, model.loraFamily);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    const handleDelete = async () => {
        setAnchor(null);
        const ok = await confirm({
            title: t("pages.admin.aiModels.loras.deleteConfirm", {
                name: lora.name,
            }),
            description: t("pages.admin.aiModels.loras.deleteWarning"),
        });
        if (ok) remove.mutate(lora.id);
    };

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                flexDirection: "column",
                gap: 1,
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",
                borderColor:
                    lora.fileExists === false
                        ? alpha(theme.palette.warning.main, 0.5)
                        : "divider",
                bgcolor: "background.paper",
                opacity: remove.isPending ? 0.5 : 1,
            })}
        >
            {confirmDialog}
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <StyledTypography
                    variant="subtitle1"
                    fontWeight={700}
                    minWidth={0}
                    sx={{ overflowWrap: "anywhere" }}
                >
                    {lora.name}
                </StyledTypography>
                <StyledChip
                    size="small"
                    variant="outlined"
                    label={t("pages.admin.aiModels.loras.strength", {
                        value: lora.strength.toFixed(2),
                    })}
                />
                {lora.fileExists === false && (
                    <StyledTooltip
                        title={t("pages.admin.aiModels.loras.noFileHint")}
                        placement="top"
                    >
                        <StyledChip
                            size="small"
                            color="warning"
                            variant="outlined"
                            icon={<WarningAmberIcon />}
                            label={t("pages.admin.aiModels.loras.noFile")}
                        />
                    </StyledTooltip>
                )}
                {lora.fileExists === null && (
                    <StyledTooltip
                        title={t("pages.admin.aiModels.loras.unchecked")}
                        placement="top"
                    >
                        <HelpOutlineIcon
                            sx={{ fontSize: 18, color: "text.secondary" }}
                        />
                    </StyledTooltip>
                )}
                <Box flex={1} />
                <StyledIconButton
                    size="small"
                    onClick={(e) => setAnchor(e.currentTarget)}
                >
                    <MoreVertIcon fontSize="small" />
                </StyledIconButton>
                <StyledMenu
                    anchorEl={anchor}
                    open={!!anchor}
                    onClose={() => setAnchor(null)}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                    transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                    <StyledMenuItem
                        onClick={() => {
                            setAnchor(null);
                            onEdit();
                        }}
                    >
                        <ListItemIcon>
                            <EditOutlinedIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.aiModels.loras.edit")}
                    </StyledMenuItem>
                    <StyledMenuItem
                        onClick={handleDelete}
                        sx={{ color: "error.main" }}
                    >
                        <ListItemIcon sx={{ color: "inherit" }}>
                            <DeleteOutlineIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.aiModels.loras.delete")}
                    </StyledMenuItem>
                </StyledMenu>
            </Box>

            <StyledTypography
                variant="caption"
                color="text.secondary"
                sx={{ fontFamily: "monospace", overflowWrap: "anywhere" }}
            >
                {lora.file}
            </StyledTypography>

            <LoraTriggers triggers={lora.triggers} />

            {lora.note && (
                <StyledTypography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: "pre-line" }}
                >
                    {lora.note}
                </StyledTypography>
            )}
            {lora.sourceUrl && (
                <StyledTypography variant="caption">
                    {t("pages.admin.aiModels.loras.source")}:{" "}
                    <Link
                        href={lora.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ overflowWrap: "anywhere" }}
                    >
                        {lora.sourceUrl}
                    </Link>
                </StyledTypography>
            )}
        </Box>
    );
}
