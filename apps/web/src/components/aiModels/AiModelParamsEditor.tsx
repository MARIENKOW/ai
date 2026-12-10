"use client";

import { useEffect, useMemo, useState } from "react";
import { Box, Grid, LinearProgress, MenuItem, Switch } from "@mui/material";
import { alpha } from "@mui/material/styles";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { useTranslations } from "next-intl";
import {
    AiCapability,
    AiModelConfig,
    AiModelDto,
    AiModelParamDto,
    AiModelParamsDto,
    AiModelSettingDto,
    AiModelSettingKey,
    AiModelSettingValue,
    isLoraSettingKey,
    isTrainingSettingKey,
} from "@myorg/shared/dto";
import { InfoPopover } from "@/components/common/InfoPopover";
import { StyledAlert } from "@/components/ui/StyledAlert";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { formatSettingValue } from "@/components/aiModels/settingValue";
import { versionSettings } from "@/components/aiModels/versionSettings";

type Value = AiModelSettingValue;
type Draft = Partial<Record<AiModelSettingKey, Value | null>>;
type LockDraft = Partial<Record<AiModelSettingKey, boolean | null>>;

/**
 * defaults — SUPERADMIN, страница модели; mine — личные значения;
 * run — «Настроить» в форме запуска: изменения на этот запуск, «Сохранить как мои»
 */
export type ParamsEditorMode = "defaults" | "mine" | "run";

/** Что форма запуска отправит (settings) и можно ли запускать */
export interface RunSettingsChange {
    /** Изменения на этот запуск: ключ → значение (сброс — значение «по умолчанию») */
    overrides: AiModelConfig;
    invalid: boolean;
}

export interface ParamsEditorSave {
    values: Draft;
    locks: LockDraft;
    /** Чьи настройки сохраняются: версия весов (выбор версии — общий для модели) */
    weightsId: string;
}

/** Подходит ли значение под настройку (то же проверит сервер) */
export function isValid(def: AiModelSettingDto, value: unknown): boolean {
    switch (def.kind) {
        case "boolean":
            return typeof value === "boolean";
        case "select":
            return typeof value === "string" && !!def.options?.includes(value);
        default:
            return (
                typeof value === "number" &&
                Number.isFinite(value) &&
                (def.kind === "float" || Number.isInteger(value)) &&
                (def.min === null || value >= def.min) &&
                (def.max === null || value <= def.max)
            );
    }
}

/**
 * Редактор настроек модели. mode «defaults» (SUPERADMIN): значения по умолчанию для всех,
 * замки, сброс к исходному (реестр). mode «mine»: личные значения; закрытые — только
 * просмотр, сброс — к значению по умолчанию. Сохраняется одной кнопкой; ошибки полей —
 * под полями (errors: ключ → ключ перевода).
 */
export function AiModelParamsEditor({
    model,
    params,
    mode,
    saving,
    errors,
    onSave,
    capability,
    onRunChange,
    onView,
    initialDraft,
}: {
    model: AiModelDto;
    params: AiModelParamsDto;
    mode: ParamsEditorMode;
    saving: boolean;
    errors: Partial<Record<string, string>>;
    onSave: (body: ParamsEditorSave) => Promise<boolean>;
    /** Только настройки этого действия (форма запуска: генерация / правка / подписи / обучение) */
    capability?: AiCapability;
    /** mode «run»: изменения на этот запуск — при каждом изменении черновика */
    onRunChange?: (change: RunSettingsChange) => void;
    /**
     * Показать настройки другой версии весов: родитель загружает params этой версии
     * (у каждой версии свои значения и границы)
     */
    onView?: (weightsId: string) => void;
    /** mode «run»: стартовые изменения («Повторить» — настройки прошлого запуска) */
    initialDraft?: AiModelConfig;
}) {
    const run = mode === "run";
    const t = useTranslations();
    const [draft, setDraft] = useState<Draft>(initialDraft ?? {});
    const [locks, setLocks] = useState<LockDraft>({});
    // Текст числовых полей — пока вводят «1.» или пусто
    const [texts, setTexts] = useState<Partial<Record<string, string>>>({});

    // Настройки той версии весов, чьи params пришли: свои значения и границы, без выключенных
    const defs = useMemo(
        () =>
            new Map(
                versionSettings(model, params.weightsId).map((d) => [d.key, d]),
            ),
        [model, params.weightsId],
    );
    const rows = params.params.filter(
        (p) =>
            defs.has(p.key) &&
            (!capability || defs.get(p.key)!.appliesTo.includes(capability)),
    );
    // Выбор версии весов — отдельным блоком над настройками версии
    const weightsRow = rows.find((p) => p.key === "weights");

    // Что сейчас в поле: черновик (null — сброс) или сохранённое
    const shown = (p: AiModelParamDto): Value => {
        if (p.key in draft) {
            const v = draft[p.key];
            if (v !== null && v !== undefined) return v;
            return mode === "defaults" ? p.registryValue : p.defaultValue;
        }
        if (mode === "defaults") return p.defaultValue;
        return p.value;
    };

    // Какую версию показываем: выбранную (в черновике или сохранённую); на странице модели
    // SUPERADMIN может открыть настройки любой версии, не меняя версию по умолчанию
    const [view, setView] = useState<string | null>(null);
    const chosen = weightsRow ? String(shown(weightsRow)) : params.weightsId;
    const viewing = mode === "defaults" ? (view ?? chosen) : chosen;
    // Пока грузятся params другой версии — поля не трогаем
    const switching = viewing !== params.weightsId;
    useEffect(() => {
        if (switching) onView?.(viewing);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewing, switching]);
    // Пришли настройки другой версии — черновик прежней (кроме выбора версии) не подходит
    const [draftFor, setDraftFor] = useState(params.weightsId);
    if (draftFor !== params.weightsId) {
        const keep = <T,>(x: Partial<Record<string, T>>) =>
            "weights" in x ? { weights: x.weights } : {};
        setDraftFor(params.weightsId);
        setDraft(keep(draft) as Draft);
        setLocks(keep(locks) as LockDraft);
        setTexts({});
    }

    // «Настроить»: форме — что изменено на этот запуск (сброс = «по умолчанию»)
    useEffect(() => {
        if (!run || !onRunChange) return;
        const overrides: AiModelConfig = {};
        for (const p of rows) {
            if (!(p.key in draft) || p.locked) continue;
            const v = draft[p.key];
            overrides[p.key] =
                v === null || v === undefined ? p.defaultValue : v;
        }
        const pendingText = Object.values(texts).some(
            (x) => x !== undefined && x.trim() === "",
        );
        const bad = rows.some((p) => {
            const v = draft[p.key];
            return (
                p.key in draft &&
                v !== null &&
                v !== undefined &&
                !isValid(defs.get(p.key)!, v)
            );
        });
        onRunChange({ overrides, invalid: pendingText || bad || switching });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draft, texts, run, switching, params.weightsId]);
    const lockedNow = (p: AiModelParamDto, def: AiModelSettingDto) =>
        p.key in locks ? (locks[p.key] ?? def.lockedByDefault) : p.locked;

    const invalid =
        switching ||
        rows.some((p) => {
            const def = defs.get(p.key)!;
            const text = texts[p.key];
            if (text !== undefined && text.trim() === "") return true;
            return p.key in draft && draft[p.key] !== null
                ? !isValid(def, draft[p.key])
                : false;
        });
    const dirty =
        Object.keys(draft).length > 0 || Object.keys(locks).length > 0;

    const setValue = (key: AiModelSettingKey, value: Value | null) => {
        setDraft((d) => ({ ...d, [key]: value }));
        // Сменили версию — показываем её настройки
        if (key === "weights") setView(null);
    };
    const reset = () => {
        setDraft({});
        setLocks({});
        setTexts({});
    };
    const save = async () => {
        if (
            await onSave({
                values: draft,
                locks,
                weightsId: params.weightsId,
            })
        ) {
            reset();
            setView(null);
        }
    };
    // Есть несохранённые настройки версии (кроме выбора версии) — другую не открываем
    const versionDirty =
        Object.keys(draft).some((k) => k !== "weights") ||
        Object.keys(locks).some((k) => k !== "weights");
    // «Сбросить к стандартным»: все мои значения — к «по умолчанию» (сохранится кнопкой)
    const resettable = rows.filter(
        (p) =>
            !p.locked &&
            (p.key in draft ? draft[p.key] !== null : p.mineValue !== null),
    );
    const resetToDefaults = () => {
        setDraft((d) => ({
            ...d,
            ...Object.fromEntries(resettable.map((p) => [p.key, null])),
        }));
        setTexts({});
    };

    const value = (p: AiModelParamDto, v: Value) =>
        formatSettingValue(model, p.key, v, t as never);
    const action = (c: string) =>
        t(`pages.admin.aiModels.capability.${c}` as never);

    // LoRA стиля и обучение LoRA — отдельными разделами под настройками генерации
    const groups = [
        {
            id: "general" as const,
            rows: rows.filter(
                (p) =>
                    p.key !== "weights" &&
                    !isTrainingSettingKey(p.key) &&
                    !isLoraSettingKey(p.key),
            ),
        },
        {
            id: "loras" as const,
            rows: rows.filter((p) => isLoraSettingKey(p.key)),
        },
        {
            id: "training" as const,
            rows: rows.filter((p) => isTrainingSettingKey(p.key)),
        },
    ].filter((g) => g.rows.length > 0);

    /** Карточка настройки: заголовок (ⓘ, замок, сброс), поле и пояснения */
    const renderCard = (p: AiModelParamDto, groupId: string) => {
        const def = defs.get(p.key)!;
        const current = shown(p);
        const locked = lockedNow(p, def);
        // В «моих» и при запуске закрытое не меняется — показываем «по умолчанию»
        const readOnly = mode !== "defaults" && locked;
        const base = mode === "defaults" ? p.registryValue : p.defaultValue;
        const changed = current !== base;
        const canReset =
            mode === "defaults"
                ? p.key in draft
                    ? draft[p.key] !== null
                    : p.defaultCustom || p.defaultInvalid
                : !readOnly &&
                  (p.key in draft
                      ? draft[p.key] !== null
                      : p.mineValue !== null);
        // У настроек обучения «только для» и так видно по разделу; в форме — одно действие
        const partial =
            !run &&
            groupId === "general" &&
            def.appliesTo.length < model.connectedFor.length;
        const draftInvalid =
            p.key in draft &&
            draft[p.key] !== null &&
            !isValid(def, draft[p.key]);
        const serverError = errors[p.key];
        const weights =
            p.key === "weights"
                ? model.weights.find((w) => w.id === current)
                : undefined;
        return (
            <Box
                sx={(theme) => ({
                    height: "100%",
                    p: 1.5,
                    borderRadius: 2,
                    border: "1px solid",
                    borderColor:
                        p.key in draft || p.key in locks
                            ? alpha(theme.palette.primary.main, 0.6)
                            : "divider",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1,
                })}
            >
                {/* Заголовок: название, ⓘ, пометки, замок и сброс */}
                <Box
                    display="flex"
                    alignItems="center"
                    gap={0.75}
                    flexWrap="wrap"
                >
                    <StyledTypography variant="subtitle2" fontWeight={700}>
                        {t(
                            `pages.admin.aiModels.settings.${p.key}.label` as never,
                        )}
                    </StyledTypography>
                    <InfoPopover
                        title={t(
                            `pages.admin.aiModels.settings.${p.key}.label` as never,
                        )}
                        text={t(
                            `pages.admin.aiModels.settings.${p.key}.hint` as never,
                        )}
                    />
                    {locked && (
                        <StyledChip
                            size="small"
                            icon={<LockOutlinedIcon />}
                            label={t("pages.admin.aiModels.params.lockedBadge")}
                            variant="outlined"
                        />
                    )}
                    {changed && !readOnly && (
                        <StyledChip
                            size="small"
                            color="primary"
                            variant="outlined"
                            label={t("pages.admin.aiModels.params.changed")}
                        />
                    )}
                    <Box flex={1} />
                    {mode === "defaults" && (
                        <StyledTooltip
                            title={t(
                                locked
                                    ? "pages.admin.aiModels.params.unlock"
                                    : "pages.admin.aiModels.params.lock",
                            )}
                        >
                            <StyledIconButton
                                size="small"
                                color={locked ? "primary" : "default"}
                                onClick={() =>
                                    setLocks((l) => ({
                                        ...l,
                                        [p.key]: !locked,
                                    }))
                                }
                            >
                                {locked ? (
                                    <LockOutlinedIcon fontSize="small" />
                                ) : (
                                    <LockOpenOutlinedIcon fontSize="small" />
                                )}
                            </StyledIconButton>
                        </StyledTooltip>
                    )}
                    {canReset && (
                        <StyledTooltip
                            title={t(
                                mode === "defaults"
                                    ? "pages.admin.aiModels.params.resetRegistry"
                                    : "pages.admin.aiModels.params.resetDefault",
                            )}
                        >
                            <StyledIconButton
                                size="small"
                                onClick={() => {
                                    setValue(p.key, null);
                                    setTexts((x) => {
                                        const next = {
                                            ...x,
                                        };
                                        delete next[p.key];
                                        return next;
                                    });
                                }}
                            >
                                <RestartAltIcon fontSize="small" />
                            </StyledIconButton>
                        </StyledTooltip>
                    )}
                </Box>

                {partial && (
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.aiModels.params.onlyFor", {
                            actions: def.appliesTo.map(action).join(", "),
                        })}
                    </StyledTypography>
                )}

                {/* Поле; у версии весов — ⓘ с её описанием */}
                <Box display="flex" alignItems="center" gap={0.5}>
                    <Box flex={1} minWidth={0}>
                        <SettingField
                            def={def}
                            model={model}
                            value={current}
                            text={texts[p.key]}
                            disabled={readOnly || saving || switching}
                            error={draftInvalid || !!serverError}
                            onText={(text) =>
                                setTexts((x) => ({
                                    ...x,
                                    [p.key]: text,
                                }))
                            }
                            onChange={(v) => setValue(p.key, v)}
                        />
                    </Box>
                    {weights?.description && (
                        <InfoPopover
                            title={weights.label}
                            text={weights.description}
                            label={t("pages.admin.aiModels.versions.about")}
                        />
                    )}
                </Box>

                {/* Пояснения под полем */}
                {(def.kind === "int" || def.kind === "float") &&
                    def.min !== null &&
                    def.max !== null && (
                        <StyledTypography
                            variant="caption"
                            color={
                                draftInvalid ? "error.main" : "text.secondary"
                            }
                        >
                            {t("pages.admin.aiModels.params.range", {
                                min: def.min,
                                max: def.max,
                            })}
                        </StyledTypography>
                    )}
                {serverError && (
                    <StyledTypography variant="caption" color="error.main">
                        {t(serverError as never)}
                    </StyledTypography>
                )}
                {mode === "defaults" && changed && (
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.aiModels.params.registryValue", {
                            value: value(p, p.registryValue),
                        })}
                    </StyledTypography>
                )}
                {mode === "defaults" &&
                    p.defaultInvalid &&
                    !(p.key in draft) && (
                        <StyledTypography
                            variant="caption"
                            color="warning.main"
                        >
                            {t("pages.admin.aiModels.params.defaultInvalid", {
                                value: value(p, p.registryValue),
                            })}
                        </StyledTypography>
                    )}
                {mode !== "defaults" && readOnly && (
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.aiModels.params.lockedMine", {
                            value: value(p, p.defaultValue),
                        })}
                        {p.mineValue !== null &&
                            ` ${t("pages.admin.aiModels.params.mineKept", {
                                value: value(p, p.mineValue),
                            })}`}
                    </StyledTypography>
                )}
                {mode !== "defaults" &&
                    p.mineIgnored === "invalid" &&
                    !(p.key in draft) && (
                        <StyledTypography
                            variant="caption"
                            color="warning.main"
                        >
                            {t("pages.admin.aiModels.params.mineInvalid", {
                                value: value(p, p.mineValue!),
                                fallback: value(p, p.defaultValue),
                            })}
                        </StyledTypography>
                    )}
                {mode !== "defaults" && !readOnly && changed && (
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.aiModels.params.differs", {
                            value: value(p, p.defaultValue),
                        })}
                    </StyledTypography>
                )}
                {def.filesReady === false && (
                    <StyledTypography variant="caption" color="warning.main">
                        {t("pages.admin.aiModels.params.filesMissing")}
                    </StyledTypography>
                )}
                {weights?.downloaded === false && (
                    <StyledTypography variant="caption" color="warning.main">
                        {t("pages.admin.aiModels.params.weightsNotDownloaded")}
                    </StyledTypography>
                )}
            </Box>
        );
    };

    if (rows.length === 0) {
        return (
            <StyledAlert severity="info">
                {t("pages.admin.aiModels.params.empty")}
            </StyledAlert>
        );
    }

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            {!run && (
                <StyledTypography variant="body2" color="text.secondary">
                    {t(
                        mode === "defaults"
                            ? "pages.admin.aiModels.params.defaultsHint"
                            : "pages.admin.aiModels.params.mineHint",
                    )}
                </StyledTypography>
            )}
            {!run && !model.connected && (
                <StyledAlert severity="info">
                    {t("pages.admin.aiModels.params.notConnectedNote")}
                </StyledAlert>
            )}

            {/* Версия весов — отдельно: у каждой версии свои настройки ниже */}
            {weightsRow && (
                <Box display="flex" flexDirection="column" gap={1}>
                    {renderCard(weightsRow, "weights")}
                    {mode === "defaults" && model.weights.length > 1 && (
                        <Box
                            display="flex"
                            alignItems="center"
                            gap={0.75}
                            flexWrap="wrap"
                        >
                            <StyledTypography
                                variant="body2"
                                color="text.secondary"
                            >
                                {t("pages.admin.aiModels.versions.viewing")}
                            </StyledTypography>
                            {model.weights.map((w) => (
                                <StyledTooltip
                                    key={w.id}
                                    title={
                                        versionDirty && w.id !== viewing
                                            ? t(
                                                  "pages.admin.aiModels.versions.saveFirst",
                                              )
                                            : ""
                                    }
                                >
                                    <span>
                                        <StyledChip
                                            size="small"
                                            label={w.label}
                                            color={
                                                w.id === viewing
                                                    ? "primary"
                                                    : "default"
                                            }
                                            variant={
                                                w.id === viewing
                                                    ? "filled"
                                                    : "outlined"
                                            }
                                            disabled={
                                                versionDirty && w.id !== viewing
                                            }
                                            onClick={() =>
                                                setView(
                                                    w.id === chosen
                                                        ? null
                                                        : w.id,
                                                )
                                            }
                                        />
                                    </span>
                                </StyledTooltip>
                            ))}
                        </Box>
                    )}
                    {groups.length > 0 && (
                        <StyledTypography
                            variant={run ? "subtitle2" : "subtitle1"}
                            fontWeight={700}
                        >
                            {t("pages.admin.aiModels.versions.settingsOf", {
                                label:
                                    model.weights.find((w) => w.id === viewing)
                                        ?.label ?? viewing,
                            })}
                        </StyledTypography>
                    )}
                </Box>
            )}
            {switching && <LinearProgress />}

            {groups.map((group) => (
                <Box
                    key={group.id}
                    display="flex"
                    flexDirection="column"
                    gap={1}
                >
                    {group.id !== "general" && !run && (
                        <Box>
                            <StyledTypography
                                variant="subtitle1"
                                fontWeight={700}
                            >
                                {t(
                                    `pages.admin.aiModels.params.${group.id}Title`,
                                )}
                            </StyledTypography>
                            <StyledTypography
                                variant="body2"
                                color="text.secondary"
                            >
                                {t(
                                    `pages.admin.aiModels.params.${group.id}Hint`,
                                )}
                            </StyledTypography>
                        </Box>
                    )}
                    {group.id !== "general" && run && (
                        <StyledTypography variant="subtitle2" fontWeight={700}>
                            {t(`pages.admin.aiModels.params.${group.id}Title`)}
                        </StyledTypography>
                    )}
                    <Grid
                        container
                        spacing={1.5}
                        columns={run ? { xs: 1, sm: 2 } : { xs: 1, md: 2 }}
                    >
                        {group.rows.map((p) => (
                            <Grid size={1} key={p.key}>
                                {renderCard(p, group.id)}
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            ))}

            {/* «Настроить»: изменения действуют на этот запуск; сохранить — станут моими */}
            {run && (dirty || resettable.length > 0) && (
                <Box
                    sx={(theme) => ({
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 1,
                        p: 1.25,
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: dirty
                            ? alpha(theme.palette.primary.main, 0.5)
                            : "divider",
                    })}
                >
                    <StyledTypography
                        variant="caption"
                        color="text.secondary"
                        flex={1}
                        minWidth={160}
                    >
                        {t(
                            dirty
                                ? "pages.admin.aiModels.params.runChanged"
                                : "pages.admin.aiModels.params.runMine",
                        )}
                    </StyledTypography>
                    {resettable.length > 0 && (
                        <StyledButton
                            size="small"
                            variant="text"
                            startIcon={<RestartAltIcon />}
                            onClick={resetToDefaults}
                            disabled={saving}
                        >
                            {t("pages.admin.aiModels.params.resetAll")}
                        </StyledButton>
                    )}
                    {dirty && (
                        <StyledButton
                            size="small"
                            variant="outlined"
                            onClick={reset}
                            disabled={saving}
                        >
                            {t("pages.admin.aiModels.params.discard")}
                        </StyledButton>
                    )}
                    {dirty && (
                        <StyledButton
                            size="small"
                            variant="contained"
                            onClick={save}
                            loading={saving}
                            disabled={invalid}
                        >
                            {t("pages.admin.aiModels.params.saveMine")}
                        </StyledButton>
                    )}
                </Box>
            )}

            {/* Сохранить / отменить — всегда под рукой, пока есть изменения */}
            {!run && dirty && (
                <Box
                    sx={(theme) => ({
                        position: "sticky",
                        bottom: 16,
                        zIndex: 2,
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 1,
                        p: 1.5,
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: alpha(theme.palette.primary.main, 0.5),
                        bgcolor: "background.paper",
                        boxShadow: 4,
                    })}
                >
                    <StyledTypography variant="body2" flex={1}>
                        {t("pages.admin.aiModels.params.unsaved")}
                    </StyledTypography>
                    <StyledButton
                        variant="outlined"
                        onClick={reset}
                        disabled={saving}
                    >
                        {t("pages.admin.aiModels.params.discard")}
                    </StyledButton>
                    <StyledButton
                        variant="contained"
                        onClick={save}
                        loading={saving}
                        disabled={invalid}
                    >
                        {t("pages.admin.aiModels.params.save")}
                    </StyledButton>
                </Box>
            )}
        </Box>
    );
}

/** Поле под тип настройки: число, выбор из списка или переключатель */
function SettingField({
    def,
    model,
    value,
    text,
    disabled,
    error,
    onText,
    onChange,
}: {
    def: AiModelSettingDto;
    model: AiModelDto;
    value: Value;
    text: string | undefined;
    disabled: boolean;
    error: boolean;
    onText: (text: string) => void;
    onChange: (value: Value) => void;
}) {
    const t = useTranslations();

    if (def.kind === "boolean") {
        return (
            <Box display="flex" alignItems="center" gap={1}>
                <Switch
                    checked={value === true}
                    // Нужных файлов нет — включить нельзя (выключить можно всегда)
                    disabled={
                        disabled || (def.filesReady === false && value !== true)
                    }
                    onChange={(_, checked) => onChange(checked)}
                />
                <StyledTypography variant="body2">
                    {t(
                        value === true
                            ? "pages.admin.aiModels.params.on"
                            : "pages.admin.aiModels.params.off",
                    )}
                </StyledTypography>
            </Box>
        );
    }

    if (def.kind === "select") {
        return (
            <StyledTextField
                select
                size="small"
                fullWidth
                value={String(value)}
                disabled={disabled}
                error={error}
                onChange={(e: { target: { value: string } }) =>
                    onChange(e.target.value)
                }
            >
                {(def.options ?? []).map((o) => {
                    const w =
                        def.key === "weights"
                            ? model.weights.find((x) => x.id === o)
                            : undefined;
                    return (
                        <MenuItem
                            key={o}
                            value={o}
                            // Нескачанную версию не выбрать (текущую оставляем видимой)
                            disabled={w?.downloaded === false && o !== value}
                        >
                            {w ? w.label : o}
                            {w?.downloaded === false &&
                                ` · ${t("pages.admin.aiModels.params.notDownloaded")}`}
                        </MenuItem>
                    );
                })}
            </StyledTextField>
        );
    }

    return (
        <StyledTextField
            size="small"
            fullWidth
            type="number"
            value={text ?? String(value)}
            // Сила LoRA: нужного файла нет — с 0 не сдвинуть (выключить можно всегда)
            disabled={disabled || (def.filesReady === false && value === 0)}
            error={error}
            // Только шаг для стрелок. min/max браузеру не отдаём: он считает допустимыми лишь
            // «min + k·шаг» и блокирует форму (lr 0,0001 при min 0,000001 и шаге 0,00001).
            // Границы проверяем сами — ошибка под полем (сервер — settings.<ключ>)
            slotProps={{
                htmlInput: {
                    step: def.step ?? 1,
                },
            }}
            onChange={(e: { target: { value: string } }) => {
                onText(e.target.value);
                const n = Number(e.target.value.replace(",", "."));
                if (e.target.value.trim() !== "" && Number.isFinite(n)) {
                    onChange(n);
                }
            }}
        />
    );
}
