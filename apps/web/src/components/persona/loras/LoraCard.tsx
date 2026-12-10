"use client";

import { useState } from "react";
import {
    Box,
    Collapse,
    DialogActions,
    DialogContent,
    DialogTitle,
    ListItemIcon,
    MenuItem,
    Slider,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { useTranslations } from "next-intl";
import {
    LoraDto,
    LoraStatus as LoraStatusType,
    TaskDto,
} from "@myorg/shared/dto";
import { relativeTime } from "@myorg/shared/utils";
import { LORA_STRENGTH_MAX, LORA_STRENGTH_MIN } from "@myorg/shared/form";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { ClientDate } from "@/components/common/ClientDate";
import { CopyToClipboard } from "@/components/features/CopyToClipboard";
import { AiModelConfigLine } from "@/components/aiModels/AiModelConfigLine";
import { LoraStatus } from "@/components/persona/loras/LoraStatus";
import { LoraSampleGrid } from "@/components/persona/loras/LoraSampleGrid";
import { useConfirm } from "@/hooks/useConfirm";
import { isActiveTask } from "@/hooks/tanstack/useTasks";
import { useDeleteLora, useUpdateLora } from "@/hooks/tanstack/useLoras";

const STATUS_COLOR: Record<
    LoraStatusType,
    "info" | "success" | "error" | "warning"
> = {
    TRAINING: "info",
    READY: "success",
    FAILED: "error",
    CANCELLED: "warning",
};

interface Props {
    lora: LoraDto;
    /** Задача обучения этой LoRA (если ещё в списке недавних) */
    task?: TaskDto;
    /** Открыта по ссылке (?lora=) — подсветить */
    highlighted?: boolean;
}

/**
 * LoRA: статус и ход обучения, чекпоинт — «наша LoRA» (по умолчанию последний),
 * сетка тестовых фото, снимок настроек. Набор или базовую модель удалили — LoRA остаётся.
 */
export function LoraCard({ lora, task, highlighted = false }: Props) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const update = useUpdateLora(lora.personaId);
    const remove = useDeleteLora(lora.personaId);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [details, setDetails] = useState(false);
    const [editing, setEditing] = useState(false);

    const lastStep = lora.checkpoints.at(-1)?.step ?? null;
    const activeStep = lora.selectedStep ?? lastStep;
    const pick = (step: number | null) =>
        update.mutate({
            id: lora.id,
            // Последний — не фиксируем шаг: так «последний» и останется последним
            body: { selectedStep: step === lastStep ? null : step },
        });
    // Пока учится (или задача после «Продолжить» ждёт очереди) — удалять нельзя
    const busy = lora.status === "TRAINING" || (!!task && isActiveTask(task));

    const handleDelete = async () => {
        setAnchor(null);
        const ok = await confirm({
            title: t("pages.admin.personas.lorasTab.card.deleteConfirm", {
                name: lora.name,
            }),
            description: t("pages.admin.personas.lorasTab.card.deleteWarning"),
        });
        if (ok) remove.mutate(lora.id);
    };

    return (
        <Box
            id={`lora-${lora.id}`}
            sx={(theme) => ({
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                p: 2,
                borderRadius: 3,
                border: "1px solid",
                borderColor: highlighted ? "primary.main" : "divider",
                bgcolor: highlighted
                    ? alpha(theme.palette.primary.main, 0.03)
                    : "background.paper",
                opacity: remove.isPending ? 0.5 : 1,
            })}
        >
            {confirmDialog}
            <LoraEditDialog
                lora={lora}
                open={editing}
                onClose={() => setEditing(false)}
            />

            {/* Шапка */}
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <StyledTypography
                    variant="h6"
                    fontWeight={800}
                    minWidth={0}
                    sx={{ overflowWrap: "anywhere" }}
                >
                    {lora.name}
                </StyledTypography>
                <StyledChip
                    size="small"
                    color={STATUS_COLOR[lora.status]}
                    variant={lora.status === "READY" ? "filled" : "outlined"}
                    label={t(
                        `pages.admin.personas.lorasTab.status.${lora.status}`,
                    )}
                />
                <ClientDate
                    date={lora.finishedAt ?? lora.createdAt}
                    variant="caption"
                    color="text.secondary"
                    format={(d, locale) =>
                        t(
                            lora.finishedAt
                                ? "pages.admin.personas.lorasTab.card.finished"
                                : "pages.admin.personas.lorasTab.card.started",
                            { time: relativeTime({ date: d, locale }) },
                        )
                    }
                />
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
                            setEditing(true);
                        }}
                    >
                        <ListItemIcon>
                            <EditOutlinedIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.personas.lorasTab.card.rename")}
                    </StyledMenuItem>
                    <StyledMenuItem
                        onClick={handleDelete}
                        disabled={busy}
                        sx={{ color: "error.main" }}
                    >
                        <ListItemIcon sx={{ color: "inherit" }}>
                            <DeleteOutlineIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.personas.lorasTab.card.delete")}
                    </StyledMenuItem>
                </StyledMenu>
            </Box>

            {/* Что и на чём учили (снимок — набор могли удалить, модель выключить) */}
            <Box display="flex" alignItems="center" gap={0.75} flexWrap="wrap">
                <StyledTypography variant="body2" color="text.secondary">
                    {t("pages.admin.personas.lorasTab.card.facts", {
                        base: lora.baseModel.name,
                        count: lora.imageCount,
                        steps: lora.totalSteps,
                        dataset: lora.dataset?.name ?? lora.datasetName,
                    })}
                    {lora.note ? ` · ${lora.note}` : ""}
                </StyledTypography>
                {!lora.baseModel.available && (
                    <StyledTooltip
                        title={t(
                            "pages.admin.personas.lorasTab.card.unavailable",
                        )}
                        placement="top"
                    >
                        <WarningAmberIcon
                            sx={{ fontSize: 18, color: "warning.main" }}
                        />
                    </StyledTooltip>
                )}
            </Box>

            {/* Триггер-слово — его пишут в промпте */}
            <Box maxWidth={320}>
                <StyledTypography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    display="block"
                    mb={0.5}
                >
                    {t("pages.admin.personas.lorasTab.card.trigger")}
                </StyledTypography>
                <CopyToClipboard
                    value={lora.triggerWord}
                    successMessage={t(
                        "pages.admin.personas.lorasTab.card.copied",
                    )}
                />
            </Box>

            {/* Что с обучением: идёт / упала / остановлена / готова — всегда явно */}
            <LoraStatus lora={lora} task={task} />

            {/* Чекпоинт — это и есть LoRA (по умолчанию последний) */}
            <StyledTextField
                select
                size="small"
                label={t("pages.admin.personas.lorasTab.card.checkpoint")}
                value={lora.checkpoints.length ? String(activeStep) : ""}
                disabled={lora.checkpoints.length === 0 || update.isPending}
                helperText={
                    lora.checkpoints.length === 0
                        ? t("pages.admin.personas.lorasTab.card.noCheckpoints")
                        : undefined
                }
                onChange={(e: { target: { value: string } }) =>
                    pick(Number(e.target.value))
                }
                sx={{ maxWidth: 320 }}
            >
                {[...lora.checkpoints].reverse().map((c) => (
                    <MenuItem key={c.step} value={String(c.step)}>
                        {t("pages.admin.personas.lorasTab.card.step", {
                            step: c.step,
                        })}
                        {c.step === lastStep &&
                            ` · ${t("pages.admin.personas.lorasTab.card.last")}`}
                    </MenuItem>
                ))}
            </StyledTextField>

            {/* Сетка тестовых фото */}
            <Box display="flex" flexDirection="column" gap={0.75}>
                <StyledTypography variant="subtitle2" fontWeight={700}>
                    {t("pages.admin.personas.lorasTab.card.samples")}
                </StyledTypography>
                {lora.samples.length > 0 && (
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.personas.lorasTab.card.samplesHint")}
                    </StyledTypography>
                )}
                <LoraSampleGrid
                    lora={lora}
                    activeStep={activeStep}
                    onPick={pick}
                    disabled={update.isPending}
                />
            </Box>

            {/* Настройки и промпты — снимок */}
            <Box>
                <StyledButton
                    size="small"
                    onClick={() => setDetails((d) => !d)}
                    endIcon={
                        <ExpandMoreIcon
                            sx={{
                                transform: details ? "rotate(180deg)" : "none",
                                transition: "transform 0.2s",
                            }}
                        />
                    }
                >
                    {t("pages.admin.personas.lorasTab.card.settings")}
                </StyledButton>
                <Collapse in={details}>
                    <Box display="flex" flexDirection="column" gap={1} pt={1}>
                        <AiModelConfigLine config={lora.config} />
                        <StyledTypography variant="caption" fontWeight={700}>
                            {t("pages.admin.personas.lorasTab.card.prompts")}
                        </StyledTypography>
                        {lora.samplePrompts.map((p, i) => (
                            <StyledTypography
                                key={i}
                                variant="caption"
                                color="text.secondary"
                            >
                                {i + 1}. {p}
                            </StyledTypography>
                        ))}
                    </Box>
                </Collapse>
            </Box>
        </Box>
    );
}

/** Название и заметка LoRA */
function LoraEditDialog({
    lora,
    open,
    onClose,
}: {
    lora: LoraDto;
    open: boolean;
    onClose: () => void;
}) {
    const t = useTranslations();
    const update = useUpdateLora(lora.personaId);
    const [name, setName] = useState(lora.name);
    const [note, setNote] = useState(lora.note ?? "");
    const [strength, setStrength] = useState(lora.strength);

    const save = () =>
        update.mutate(
            { id: lora.id, body: { name: name.trim(), note, strength } },
            { onSuccess: onClose },
        );

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle sx={{ pb: 1 }}>
                {t("pages.admin.personas.lorasTab.card.renameTitle")}
            </DialogTitle>
            <DialogContent
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    pt: "7px !important",
                }}
            >
                <StyledTextField
                    label={t("pages.admin.personas.lorasTab.form.name")}
                    value={name}
                    autoFocus
                    onChange={(e: { target: { value: string } }) =>
                        setName(e.target.value)
                    }
                />
                <StyledTextField
                    label={t("pages.admin.personas.lorasTab.form.note")}
                    value={note}
                    multiline
                    minRows={2}
                    onChange={(e: { target: { value: string } }) =>
                        setNote(e.target.value)
                    }
                />
                {/* Сила по умолчанию — с ней LoRA добавляется в генерацию */}
                <Box>
                    <Box display="flex" justifyContent="space-between">
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                            fontWeight={600}
                        >
                            {t("pages.admin.aiModels.loras.form.strength")}
                        </StyledTypography>
                        <StyledTypography variant="caption" fontWeight={700}>
                            {strength.toFixed(2)}
                        </StyledTypography>
                    </Box>
                    <Slider
                        size="small"
                        min={LORA_STRENGTH_MIN}
                        max={LORA_STRENGTH_MAX}
                        step={0.05}
                        value={strength}
                        onChange={(_, v) => setStrength(v as number)}
                    />
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.aiModels.loras.form.strengthHint")}
                    </StyledTypography>
                </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <StyledButton onClick={onClose}>
                    {t("common.cancel")}
                </StyledButton>
                <StyledButton
                    variant="contained"
                    loading={update.isPending}
                    disabled={!name.trim()}
                    onClick={save}
                >
                    {t("pages.admin.personas.page.save")}
                </StyledButton>
            </DialogActions>
        </StyledDialog>
    );
}
