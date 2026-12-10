"use client";

import { ReactNode, useState } from "react";
import { Box, Collapse } from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useTranslations } from "next-intl";
import { AiCapability, AiModelDto } from "@myorg/shared/dto";
import {
    AiModelParamsEditor,
    ParamsEditorSave,
    RunSettingsChange,
} from "@/components/aiModels/AiModelParamsEditor";
import { paramFieldErrors } from "@/components/aiModels/paramErrors";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import {
    useMyAiModelParams,
    useSaveMyAiModelParams,
} from "@/hooks/tanstack/useAiModels";

/**
 * «Настроить» в форме запуска (генерация, «Дополнить», подписи, обучение): кнопка раскрывает
 * настройки выбранной модели — только для этого действия. Значения — мои сохранённые
 * (или «по умолчанию»); изменения действуют на этот запуск, «Сохранить как мои» — и дальше.
 * Закрытые суперадмином — только просмотр (сервер тоже проверяет).
 *
 * Ставить с key={model.id}: другая модель — свои настройки и пустые изменения.
 */
export function ModelRunSettings({
    model,
    capability,
    errors,
    onChange,
    defaultOpen = false,
    actions,
}: {
    model: AiModelDto;
    capability: AiCapability;
    /** Ошибки полей с сервера после запуска (settings.<ключ> → ключ перевода) */
    errors?: Record<string, string>;
    onChange: (change: RunSettingsChange) => void;
    defaultOpen?: boolean;
    /** Справа от «Настроить» в той же строке (например, ⓘ «О модели»); настройки — под строкой */
    actions?: ReactNode;
}) {
    const t = useTranslations();
    const [open, setOpen] = useState(defaultOpen);
    const [changed, setChanged] = useState(0);
    // Чьи настройки показываем: версия весов, выбранная в «Настроить» (нет — моя)
    const [weights, setWeights] = useState<string>();
    const params = useMyAiModelParams(model.id, true, weights);
    const save = useSaveMyAiModelParams();
    const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});
    // Сервер отказал по настройке — раскрываем, чтобы было видно, где
    const hasErrors = !!errors && Object.keys(errors).length > 0;

    const handleSave = async ({ values, weightsId }: ParamsEditorSave) => {
        setSaveErrors({});
        try {
            await save.mutateAsync({
                id: model.id,
                body: { values, weightsId },
            });
            return true;
        } catch (e) {
            setSaveErrors(paramFieldErrors(e));
            return false;
        }
    };

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <StyledButton
                    size="small"
                    variant={open || hasErrors ? "outlined" : "text"}
                    startIcon={<TuneIcon />}
                    endIcon={
                        open || hasErrors ? (
                            <ExpandLessIcon />
                        ) : (
                            <ExpandMoreIcon />
                        )
                    }
                    onClick={() => setOpen((o) => !o)}
                >
                    {t("pages.admin.aiModels.params.configure")}
                </StyledButton>
                {changed > 0 && (
                    <StyledChip
                        size="small"
                        color="primary"
                        variant="outlined"
                        label={t(
                            "pages.admin.aiModels.params.runChangedCount",
                            {
                                count: changed,
                            },
                        )}
                    />
                )}
                {actions}
            </Box>
            <Collapse in={open || hasErrors}>
                {params.error && !params.data ? (
                    <ErrorHandlerElement
                        error={params.error}
                        reset={() => params.refetch()}
                    />
                ) : !params.data ? (
                    <LoadingElement />
                ) : (
                    <AiModelParamsEditor
                        model={model}
                        params={params.data}
                        mode="run"
                        capability={capability}
                        saving={save.isPending}
                        errors={{ ...errors, ...saveErrors }}
                        onSave={handleSave}
                        onView={setWeights}
                        onRunChange={(change) => {
                            setChanged(Object.keys(change.overrides).length);
                            onChange(change);
                        }}
                    />
                )}
            </Collapse>
        </Box>
    );
}
