"use client";

import { useState } from "react";
import {
    Box,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    MenuItem,
    Radio,
    RadioGroup,
    ToggleButton,
    ToggleButtonGroup,
} from "@mui/material";
import SubjectIcon from "@mui/icons-material/Subject";
import { useTranslations } from "next-intl";
import { DatasetImageDto } from "@myorg/shared/dto";
import { DESCRIBE_MODES, DescribeMode } from "@myorg/shared/form";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledAlert } from "@/components/ui/StyledAlert";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { useDescribeImages } from "@/hooks/tanstack/useDatasetMutations";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { ModelRunSettings } from "@/components/aiModels/ModelRunSettings";
import { RunSettingsChange } from "@/components/aiModels/AiModelParamsEditor";
import { runSettingsErrors } from "@/components/aiModels/paramErrors";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

type Scope = "missing" | "all";

interface Props {
    personaId: string;
    datasetId: string;
    open: boolean;
    /** Какие фото подписывать: весь набор или выбранные */
    images: DatasetImageDto[];
    onClose: () => void;
    onStarted?: () => void;
}

const hasCaption = (image: DatasetImageDto) => image.caption.trim().length > 0;

/**
 * «Подписать фото»: подписи к фото набора (Florence-2) одной задачей.
 * По умолчанию — только фото без подписи; «Все» — с заменой (предупреждаем о ручных подписях).
 */
export function DatasetCaptionDialog({
    personaId,
    datasetId,
    open,
    images,
    onClose,
    onStarted,
}: Props) {
    const t = useTranslations();
    const describe = useDescribeImages(personaId, datasetId);
    const [scope, setScope] = useState<Scope>("missing");
    const [mode, setMode] = useState<DescribeMode>("caption");
    // Модель подписей — «по умолчанию» (или первая подключённая); «Настроить» — её настройки
    const available = useAvailableAiModels(["CAPTION"]);
    const captionModels = (available.data?.models ?? []).filter((m) =>
        m.connectedFor.includes("CAPTION"),
    );
    // Выбор модели (если их несколько); по умолчанию — «по умолчанию» для подписей
    const [modelId, setModelId] = useState<string | null>(null);
    const model =
        captionModels.find((m) => m.id === modelId) ??
        captionModels.find((m) => m.id === available.data?.defaults.CAPTION) ??
        captionModels[0];
    const [run, setRun] = useState<RunSettingsChange>({
        overrides: {},
        invalid: false,
    });
    const [settingsErrors, setSettingsErrors] = useState<
        Record<string, string>
    >({});

    const missing = images.filter((i) => !hasCaption(i));
    const targets = scope === "missing" ? missing : images;
    // Подпись есть, а пометки «автоматическая» нет — писали или правили руками
    const manual = images.filter((i) => hasCaption(i) && !i.captionMeta);

    const submit = () => {
        setSettingsErrors({});
        describe.mutate(
            {
                imageIds: targets.map((i) => i.id),
                mode,
                save: true,
                overwrite: scope === "all",
                modelId: model?.id,
                settings:
                    Object.keys(run.overrides).length > 0
                        ? run.overrides
                        : undefined,
            },
            {
                onError: (error) => setSettingsErrors(runSettingsErrors(error)),
                onSuccess: () => {
                    snackbarSuccess(
                        t("pages.admin.personas.photos.captionRun.started"),
                    );
                    onStarted?.();
                    onClose();
                },
            },
        );
    };

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle sx={{ pb: 1 }}>
                <Box display="flex" alignItems="center" gap={1}>
                    <SubjectIcon color="secondary" />
                    {t("pages.admin.personas.photos.captionRun.title")}
                </Box>
            </DialogTitle>
            <DialogContent
                sx={{ display: "flex", flexDirection: "column", gap: 2 }}
            >
                <RadioGroup
                    value={scope}
                    onChange={(e) => setScope(e.target.value as Scope)}
                >
                    <FormControlLabel
                        value="missing"
                        control={<Radio />}
                        label={t(
                            "pages.admin.personas.photos.captionRun.scopeMissing",
                            { count: missing.length },
                        )}
                    />
                    <FormControlLabel
                        value="all"
                        control={<Radio />}
                        label={
                            <Box>
                                {t(
                                    "pages.admin.personas.photos.captionRun.scopeAll",
                                    { count: images.length },
                                )}
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                    display="block"
                                >
                                    {t(
                                        "pages.admin.personas.photos.captionRun.scopeAllHint",
                                    )}
                                </StyledTypography>
                            </Box>
                        }
                    />
                </RadioGroup>

                {scope === "all" && manual.length > 0 && (
                    <StyledAlert severity="warning">
                        {t(
                            "pages.admin.personas.photos.captionRun.manualWarning",
                            { count: manual.length },
                        )}
                    </StyledAlert>
                )}
                {targets.length === 0 && (
                    <StyledAlert severity="info">
                        {t("pages.admin.personas.photos.captionRun.nothing")}
                    </StyledAlert>
                )}

                <Box display="flex" flexDirection="column" gap={0.75}>
                    <StyledTypography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={600}
                    >
                        {t("pages.admin.personas.photos.captionRun.mode")}
                    </StyledTypography>
                    <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={mode}
                        onChange={(_, value: DescribeMode | null) =>
                            value && setMode(value)
                        }
                    >
                        {DESCRIBE_MODES.map((m) => (
                            <ToggleButton
                                key={m}
                                value={m}
                                sx={{ px: 1.5, textTransform: "none" }}
                            >
                                {t(
                                    `pages.admin.personas.photos.describe.modes.${m}`,
                                )}
                            </ToggleButton>
                        ))}
                    </ToggleButtonGroup>
                    <StyledTypography
                        variant="caption"
                        color="text.secondary"
                        lineHeight={1.4}
                    >
                        {t(
                            `pages.admin.personas.photos.describe.modeHint.${mode}`,
                        )}
                    </StyledTypography>
                </Box>

                {captionModels.length > 1 && model && (
                    <StyledTextField
                        select
                        size="small"
                        label={t("pages.admin.personas.photos.generate.model")}
                        value={model.id}
                        onChange={(e) => setModelId(e.target.value)}
                    >
                        {captionModels.map((m) => (
                            <MenuItem key={m.id} value={m.id}>
                                {m.name}
                            </MenuItem>
                        ))}
                    </StyledTextField>
                )}
                {model && (
                    <ModelRunSettings
                        key={model.id}
                        model={model}
                        capability="CAPTION"
                        errors={settingsErrors}
                        onChange={setRun}
                    />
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
                        variant="contained"
                        color="secondary"
                        startIcon={<SubjectIcon />}
                        disabled={targets.length === 0 || run.invalid}
                        loading={describe.isPending}
                        onClick={submit}
                    >
                        {t("pages.admin.personas.photos.captionRun.submit", {
                            count: targets.length,
                        })}
                    </StyledButton>
                </Box>
            </DialogContent>
        </StyledDialog>
    );
}
