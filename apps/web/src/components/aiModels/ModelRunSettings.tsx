"use client";

import { ReactNode, useEffect, useState } from "react";
import { Box, Collapse } from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useTranslations } from "next-intl";
import {
    AiCapability,
    AiModelConfig,
    AiModelDto,
    AiModelSettingKey,
    AiModelSettingValue,
} from "@myorg/shared/dto";
import {
    AiModelParamsEditor,
    isValid,
    ParamsEditorSave,
    RunSettingsChange,
} from "@/components/aiModels/AiModelParamsEditor";
import { versionSettings } from "@/components/aiModels/versionSettings";
import { paramFieldErrors } from "@/components/aiModels/paramErrors";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import {
    useMyAiModelParams,
    useSaveMyAiModelParams,
} from "@/hooks/tanstack/useAiModels";

/** «Повторить»: настройку прошлого запуска подставить нельзя — что было и что будет вместо */
export interface SeedIssue {
    key: AiModelSettingKey;
    /** locked — закрыта суперадмином; invalid — вне границ; missing — версии весов нет / не скачана */
    reason: "locked" | "invalid" | "missing";
    value: AiModelSettingValue;
    used: AiModelSettingValue;
}

/**
 * «Настроить» в форме запуска (генерация, «Дополнить», подписи, обучение): кнопка раскрывает
 * настройки выбранной модели — только для этого действия. Значения — мои сохранённые
 * (или «по умолчанию»); изменения действуют на этот запуск, «Сохранить как мои» — и дальше.
 * Закрытые суперадмином — только просмотр (сервер тоже проверяет).
 *
 * Ставить с key={model.id}: другая модель — свои настройки и пустые изменения.
 *
 * seed («Повторить») — настройки прошлого запуска: подставляются как изменения этого запуска
 * (сначала версия весов — у каждой свои значения и границы, потом остальное); что подставить
 * нельзя — в onSeedIssues, вместо него — текущее значение.
 */
export function ModelRunSettings({
    model,
    capability,
    errors,
    onChange,
    defaultOpen = false,
    actions,
    seed,
    onSeedIssues,
}: {
    model: AiModelDto;
    capability: AiCapability;
    /** Ошибки полей с сервера после запуска (settings.<ключ> → ключ перевода) */
    errors?: Record<string, string>;
    onChange: (change: RunSettingsChange) => void;
    defaultOpen?: boolean;
    /** Справа от «Настроить» в той же строке (например, ⓘ «О модели»); настройки — под строкой */
    actions?: ReactNode;
    seed?: AiModelConfig;
    onSeedIssues?: (issues: SeedIssue[]) => void;
}) {
    const t = useTranslations();
    const [open, setOpen] = useState(defaultOpen);
    const [changed, setChanged] = useState(0);
    // Чьи настройки показываем: версия весов, выбранная в «Настроить» (нет — моя)
    const [weights, setWeights] = useState<string>();
    const params = useMyAiModelParams(model.id, true, weights);
    const ready = !!params.data && !params.isPlaceholderData;

    // «Повторить»: шаг 1 — версия весов, шаг 2 — остальные настройки этой версии
    const [seedStep, setSeedStep] = useState<"weights" | "values" | "done">(
        seed ? "weights" : "done",
    );
    const [seedWeights, setSeedWeights] = useState<string>();
    const [initialDraft, setInitialDraft] = useState<AiModelConfig>();
    const [issues, setIssues] = useState<SeedIssue[]>([]);
    if (seed && seedStep === "weights" && ready) {
        const row = params.data!.params.find((p) => p.key === "weights");
        const want = seed.weights;
        let target = params.data!.weightsId;
        if (row && typeof want === "string" && want !== row.value) {
            const version = model.weights.find((w) => w.id === want);
            if (!version || version.downloaded === false)
                setIssues([
                    {
                        key: "weights",
                        reason: "missing",
                        value: want,
                        used: row.value,
                    },
                ]);
            else if (row.locked)
                setIssues([
                    {
                        key: "weights",
                        reason: "locked",
                        value: want,
                        used: row.value,
                    },
                ]);
            else target = want;
        }
        setSeedWeights(target);
        if (target !== params.data!.weightsId) setWeights(target);
        setSeedStep("values");
    }
    if (
        seed &&
        seedStep === "values" &&
        ready &&
        params.data!.weightsId === seedWeights
    ) {
        const defs = new Map(
            versionSettings(model, params.data!.weightsId).map((d) => [
                d.key,
                d,
            ]),
        );
        const draft: AiModelConfig = {};
        const found: SeedIssue[] = [];
        for (const p of params.data!.params) {
            if (p.key === "weights") {
                // Версию выбрали на шаге 1 — в черновик, чтобы ушла в запуск
                if (p.value !== seedWeights) draft.weights = seedWeights;
                continue;
            }
            const def = defs.get(p.key);
            if (!def || !def.appliesTo.includes(capability)) continue;
            const v = seed[p.key];
            if (v === undefined || v === p.value) continue;
            if (p.locked)
                found.push({
                    key: p.key,
                    reason: "locked",
                    value: v,
                    used: p.value,
                });
            else if (!isValid(def, v))
                found.push({
                    key: p.key,
                    reason: "invalid",
                    value: v,
                    used: p.value,
                });
            else draft[p.key] = v;
        }
        setInitialDraft(draft);
        setIssues((prev) => [...prev, ...found]);
        setSeedStep("done");
    }
    // Итог подстановки — форме (предупреждения), один раз
    useEffect(() => {
        if (seed && seedStep === "done") onSeedIssues?.(issues);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [seedStep]);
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
                ) : !params.data || seedStep !== "done" ? (
                    <LoadingElement />
                ) : (
                    <AiModelParamsEditor
                        model={model}
                        params={params.data}
                        mode="run"
                        initialDraft={initialDraft}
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
