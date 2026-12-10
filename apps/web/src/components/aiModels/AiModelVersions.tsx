"use client";

import { useState } from "react";
import { Box, Link, ListItemIcon } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import StarOutlineIcon from "@mui/icons-material/StarOutline";
import { useTranslations } from "next-intl";
import { AiModelDto, AiModelWeightsDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { weightsStatus } from "@/components/aiModels/AiModelWeights";
import {
    ModelVersionDialog,
    versionSettingDefs,
} from "@/components/aiModels/ModelVersionDialog";
import { formatSettingValue } from "@/components/aiModels/settingValue";
import { useConfirm } from "@/hooks/useConfirm";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import {
    useDeleteModelVersion,
    useSetMainModelVersion,
} from "@/hooks/tanstack/useAiModels";

/** undefined — окно закрыто; иначе — правка (version) или добавление (from — на основе) */
type DialogState =
    | { version?: AiModelWeightsDto; from?: AiModelWeightsDto }
    | undefined;

/**
 * Вкладка «Версии весов» на странице модели (SUPERADMIN): все версии модели хранятся в базе —
 * файлы, свои настройки, описание. «Добавить версию» (можно взять настройки существующей),
 * «Изменить», «Сделать основной», «Удалить» (кроме основной)
 */
export function AiModelVersions({ model }: { model: AiModelDto }) {
    const t = useTranslations();
    const [dialog, setDialog] = useState<DialogState>(undefined);

    return (
        <Box display="flex" flexDirection="column" gap={1.5}>
            <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap={1}
            >
                <StyledTypography variant="h6" fontWeight={700}>
                    {t("pages.admin.aiModels.versions.title")}
                    {` · ${model.weights.length}`}
                </StyledTypography>
                <StyledButton
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setDialog({ from: model.weights[0] })}
                >
                    {t("pages.admin.aiModels.versions.add")}
                </StyledButton>
            </Box>
            <StyledTypography variant="body2" color="text.secondary">
                {t("pages.admin.aiModels.versions.hint")}
            </StyledTypography>

            <ModelVersionDialog
                model={model}
                open={dialog !== undefined}
                version={dialog?.version}
                from={dialog?.from}
                onClose={() => setDialog(undefined)}
            />

            {model.weights.map((w, i) => (
                <VersionRow
                    key={w.id}
                    model={model}
                    version={w}
                    main={i === 0}
                    onEdit={() => setDialog({ version: w })}
                    onCopy={() => setDialog({ from: w })}
                />
            ))}
        </Box>
    );
}

function VersionRow({
    model,
    version,
    main,
    onEdit,
    onCopy,
}: {
    model: AiModelDto;
    version: AiModelWeightsDto;
    /** Основная (первая): по умолчанию; её файлы — у пустых слотов других версий */
    main: boolean;
    onEdit: () => void;
    onCopy: () => void;
}) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const remove = useDeleteModelVersion(model.id);
    const setMain = useSetMainModelVersion(model.id);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const status = weightsStatus(version);
    // Версия в базе (у моделей со слотами — все): можно менять
    const editable = !!version.customId;

    const handleDelete = async () => {
        setAnchor(null);
        if (!version.customId) return;
        const ok = await confirm({
            title: t("pages.admin.aiModels.versions.deleteConfirm", {
                name: version.label,
            }),
            description: t("pages.admin.aiModels.versions.deleteWarning"),
        });
        if (ok) remove.mutate(version.customId);
    };

    // Свои настройки версии: «Шаги: 28 (1–80)», «Расширитель промпта: нет у версии»
    const own = versionSettingDefs(model).flatMap((def) => {
        const s = version.settings[def.key];
        if (!s) return [];
        const label = t(
            `pages.admin.aiModels.settings.${def.key}.label` as never,
        );
        if (s.enabled === false) {
            return [`${label}: ${t("pages.admin.aiModels.versions.off")}`];
        }
        const value = formatSettingValue(
            model,
            def.key,
            s.default ?? def.default,
            t as never,
        );
        const min = s.min ?? def.min;
        const max = s.max ?? def.max;
        const range =
            (s.min !== undefined || s.max !== undefined) &&
            min !== null &&
            max !== null
                ? ` (${min}–${max})`
                : "";
        return [`${label}: ${value}${range}`];
    });
    const files = model.slots.flatMap((slot) => {
        const file = version.slotFiles[slot.name];
        return file
            ? [
                  `${t(`pages.admin.aiModels.versions.form.slot.${slot.name}`)}: ${file}`,
              ]
            : [];
    });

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
                    version.downloaded === false
                        ? alpha(theme.palette.warning.main, 0.5)
                        : "divider",
                bgcolor: "background.paper",
                opacity: remove.isPending || setMain.isPending ? 0.5 : 1,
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
                    {version.label}
                </StyledTypography>
                {main && (
                    <StyledTooltip
                        title={t("pages.admin.aiModels.versions.mainHint")}
                        placement="top"
                    >
                        <StyledChip
                            size="small"
                            color="primary"
                            variant="outlined"
                            icon={<StarOutlineIcon />}
                            label={t("pages.admin.aiModels.versions.main")}
                        />
                    </StyledTooltip>
                )}
                <StyledChip
                    size="small"
                    icon={status.icon}
                    color={status.color}
                    variant="outlined"
                    label={t(`pages.admin.aiModels.weights.${status.key}`)}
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
                    {editable && (
                        <StyledMenuItem
                            onClick={() => {
                                setAnchor(null);
                                onEdit();
                            }}
                        >
                            <ListItemIcon>
                                <EditOutlinedIcon fontSize="small" />
                            </ListItemIcon>
                            {t("pages.admin.aiModels.versions.edit")}
                        </StyledMenuItem>
                    )}
                    {editable && !main && (
                        <StyledMenuItem
                            onClick={() => {
                                setAnchor(null);
                                if (version.customId) {
                                    setMain.mutate(version.customId);
                                }
                            }}
                        >
                            <ListItemIcon>
                                <StarOutlineIcon fontSize="small" />
                            </ListItemIcon>
                            {t("pages.admin.aiModels.versions.makeMain")}
                        </StyledMenuItem>
                    )}
                    <StyledMenuItem
                        onClick={() => {
                            setAnchor(null);
                            onCopy();
                        }}
                    >
                        <ListItemIcon>
                            <ContentCopyIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.aiModels.versions.copy")}
                    </StyledMenuItem>
                    {editable && !main && (
                        <StyledMenuItem
                            onClick={handleDelete}
                            sx={{ color: "error.main" }}
                        >
                            <ListItemIcon sx={{ color: "inherit" }}>
                                <DeleteOutlineIcon fontSize="small" />
                            </ListItemIcon>
                            {t("pages.admin.aiModels.versions.delete")}
                        </StyledMenuItem>
                    )}
                </StyledMenu>
            </Box>

            {version.description && (
                <StyledTypography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: "pre-line" }}
                >
                    {version.description}
                </StyledTypography>
            )}

            {files.length > 0 && (
                <Box display="flex" flexDirection="column">
                    {files.map((f) => (
                        <StyledTypography
                            key={f}
                            variant="caption"
                            color="text.secondary"
                            sx={{
                                fontFamily: "monospace",
                                overflowWrap: "anywhere",
                            }}
                        >
                            {f}
                        </StyledTypography>
                    ))}
                </Box>
            )}

            <StyledTypography variant="caption" color="text.secondary">
                {own.length
                    ? t("pages.admin.aiModels.versions.ownSettings", {
                          list: own.join(" · "),
                      })
                    : t("pages.admin.aiModels.versions.noOwnSettings")}
            </StyledTypography>

            {version.sourceUrl && (
                <StyledTypography variant="caption">
                    {t("pages.admin.aiModels.versions.source")}:{" "}
                    <Link
                        href={version.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ overflowWrap: "anywhere" }}
                    >
                        {version.sourceUrl}
                    </Link>
                </StyledTypography>
            )}
        </Box>
    );
}
