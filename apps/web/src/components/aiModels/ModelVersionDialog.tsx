"use client";

import { useState } from "react";
import {
    Autocomplete,
    Box,
    Collapse,
    DialogContent,
    DialogTitle,
    MenuItem,
    Switch,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    AiLoaderSlot,
    AiModelDto,
    AiModelSettingDto,
    AiModelSettingKey,
    AiModelSettingValue,
    AiModelSlotDto,
    AiModelWeightsDto,
    AiVersionSettingDto,
    isTrainingSettingKey,
} from "@myorg/shared/dto";
import {
    SaveModelVersionDtoInput,
    SaveModelVersionSchema,
} from "@myorg/shared/form";
import { MessageKeyType } from "@myorg/shared/i18n";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledAlert } from "@/components/ui/StyledAlert";
import { InfoPopover } from "@/components/common/InfoPopover";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FieldControll from "@/components/wrappers/form/FieldControll";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormAlert from "@/components/features/form/FormAlert";
import useForm from "@/hooks/useForm";
import {
    useModelVersionFiles,
    useSaveModelVersion,
} from "@/hooks/tanstack/useAiModels";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import {
    ComfyFileOption,
    ComfyFilePath,
    normalizeComfyFile,
} from "@/components/aiModels/comfyFiles";

/** Настройки версии — отдельным состоянием окна (числа — текстом, пока вводят) */
type Values = Omit<SaveModelVersionDtoInput, "settings">;
type Value = AiModelSettingValue;
interface SettingRow {
    enabled: boolean;
    /** Стандартное значение: число — текстом, да/нет, вариант списка */
    value: string | boolean;
    min: string;
    max: string;
}
type Rows = Partial<Record<AiModelSettingKey, SettingRow>>;

const normalize = normalizeComfyFile;
const numeric = (def: AiModelSettingDto) =>
    def.kind === "int" || def.kind === "float";
const text = (n: number | null | undefined) =>
    n === null || n === undefined ? "" : String(n);
const toNumber = (s: string) => Number(s.trim().replace(",", "."));

/** Какие настройки бывают у версии: все, кроме выбора версии и обучения (оно общее для модели) */
export const versionSettingDefs = (model: AiModelDto) =>
    model.settings.filter(
        (d) => d.key !== "weights" && !isTrainingSettingKey(d.key),
    );

/** Строки таблицы: общие настройки модели с наложенными своими значениями версии */
function rowsFrom(model: AiModelDto, version?: AiModelWeightsDto): Rows {
    const rows: Rows = {};
    for (const def of versionSettingDefs(model)) {
        const own: AiVersionSettingDto = version?.settings[def.key] ?? {};
        const value = own.default ?? def.default;
        rows[def.key] = {
            enabled: own.enabled !== false,
            value: typeof value === "number" ? String(value) : value,
            min: text(own.min ?? def.min),
            max: text(own.max ?? def.max),
        };
    }
    return rows;
}

/** Ошибка строки: число не число, «от» больше «до», стандартное вне границ */
function rowError(def: AiModelSettingDto, row: SettingRow): string | null {
    if (!row.enabled || !numeric(def)) return null;
    const v = toNumber(String(row.value));
    const min = row.min.trim() === "" ? null : toNumber(row.min);
    const max = row.max.trim() === "" ? null : toNumber(row.max);
    const bad = (n: number | null) =>
        n !== null &&
        (!Number.isFinite(n) || (def.kind === "int" && !Number.isInteger(n)));
    if (String(row.value).trim() === "" || bad(v) || bad(min) || bad(max)) {
        return "pages.admin.aiModels.versions.form.notNumber";
    }
    if (min !== null && max !== null && min > max) {
        return "pages.admin.aiModels.versions.form.badRange";
    }
    if ((min !== null && v < min) || (max !== null && v > max)) {
        return "pages.admin.aiModels.versions.form.outOfRange";
    }
    return null;
}

/** Своё у версии — только отличия от общих настроек модели */
function ownSettings(
    model: AiModelDto,
    rows: Rows,
): Partial<Record<AiModelSettingKey, AiVersionSettingDto>> {
    const out: Partial<Record<AiModelSettingKey, AiVersionSettingDto>> = {};
    for (const def of versionSettingDefs(model)) {
        const row = rows[def.key];
        if (!row) continue;
        if (!row.enabled) {
            out[def.key] = { enabled: false };
            continue;
        }
        const own: AiVersionSettingDto = {};
        const value: Value = numeric(def)
            ? toNumber(String(row.value))
            : row.value;
        if (value !== def.default) own.default = value;
        if (numeric(def)) {
            const min = row.min.trim() === "" ? null : toNumber(row.min);
            const max = row.max.trim() === "" ? null : toNumber(row.max);
            if (min !== null && min !== def.min) own.min = min;
            if (max !== null && max !== def.max) own.max = max;
        }
        if (Object.keys(own).length) out[def.key] = own;
    }
    return out;
}

interface Props {
    model: AiModelDto;
    open: boolean;
    /** Есть — правка добавленной версии */
    version?: AiModelWeightsDto;
    /** Добавление: сразу взять настройки из этой версии */
    from?: AiModelWeightsDto;
    onClose: () => void;
}

/**
 * «Добавить версию» / «Изменить версию»: название, описание (ⓘ у выбора версии), файлы по
 * слотам шаблона модели, свои стандартные значения и границы настроек, ссылка.
 * «Взять настройки из…» подставляет всё из существующей версии
 */
export function ModelVersionDialog(props: Props) {
    const t = useTranslations();
    return (
        <StyledDialog
            open={props.open}
            onClose={props.onClose}
            fullWidth
            maxWidth="md"
        >
            <DialogTitle sx={{ pb: 1 }}>
                {t(
                    props.version
                        ? "pages.admin.aiModels.versions.edit"
                        : "pages.admin.aiModels.versions.add",
                )}
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                {props.open && (
                    <ModelVersionForm
                        key={`${props.version?.id ?? "new"}-${props.from?.id ?? ""}`}
                        {...props}
                    />
                )}
            </DialogContent>
        </StyledDialog>
    );
}

function ModelVersionForm({ model, version, from, onClose }: Props) {
    const t = useTranslations();
    const save = useSaveModelVersion(model.id);
    const source = version ?? from;
    const [fromId, setFromId] = useState(from?.id ?? "");
    const [rows, setRows] = useState<Rows>(() => rowsFrom(model, source));
    // Ошибки настроек с сервера (settings.<ключ>)
    const [serverErrors, setServerErrors] = useState<Record<string, string>>(
        {},
    );
    const base = model.weights[0];
    // Основная (или первая у модели): нужны все файлы — пустые слоты других берут её
    const isMain = version ? base?.id === version.id : !base;
    // Энкодер и VAE почти всегда как у основной — спрятаны, пока не нужны
    const [more, setMore] = useState(isMain);

    const form = useForm<Values>({
        resolver: zodResolver(
            SaveModelVersionSchema.omit({ settings: true }),
        ) as never,
        defaultValues: {
            label: version?.label ?? "",
            description: source?.description ?? "",
            sourceUrl: version?.sourceUrl ?? "",
            files: {
                model: source?.slotFiles.model ?? "",
                clip: source?.slotFiles.clip ?? "",
                vae: source?.slotFiles.vae ?? "",
            },
        },
    });

    /** «Взять настройки из…»: файлы, описание и настройки выбранной версии */
    const takeFrom = (id: string) => {
        setFromId(id);
        const w = model.weights.find((x) => x.id === id);
        if (!w) return;
        for (const slot of model.slots) {
            form.setValue(`files.${slot.name}`, w.slotFiles[slot.name] ?? "", {
                shouldDirty: true,
            });
        }
        if (!form.getValues("description")?.trim()) {
            form.setValue("description", w.description ?? "", {
                shouldDirty: true,
            });
        }
        setRows(rowsFrom(model, w));
        setServerErrors({});
    };

    const setRow = (key: AiModelSettingKey, patch: Partial<SettingRow>) => {
        setRows((r) => ({ ...r, [key]: { ...r[key]!, ...patch } }));
        setServerErrors((e) => {
            const next = { ...e };
            delete next[key];
            return next;
        });
    };

    const defs = versionSettingDefs(model);
    const rowsInvalid = defs.some(
        (d) => rows[d.key] && rowError(d, rows[d.key]!),
    );

    const handleSubmit: CustomSubmitHandler<Values> = async (
        values,
        { setError },
    ) => {
        if (rowsInvalid) return;
        setServerErrors({});
        try {
            await save.mutateAsync({
                versionId: version?.customId ?? undefined,
                body: { ...values, settings: ownSettings(model, rows) },
            });
            onClose();
        } catch (error) {
            errorFormHandlerWithAlert({
                error,
                t,
                formValues: values,
                setError,
            });
            // Ошибки вложенных полей: files.<слот> — под полем, settings.<ключ> — в строке
            const fields = (
                error as { data?: { fields?: Record<string, string[]> } }
            )?.data?.fields;
            const own: Record<string, string> = {};
            for (const [k, v] of Object.entries(fields ?? {})) {
                if (k.startsWith("files.") && k !== "files.model")
                    setMore(true);
                if (k.startsWith("files.")) {
                    setError(k as `files.${AiLoaderSlot}`, {
                        type: "server",
                        message: v[0],
                    });
                }
                if (k.startsWith("settings.")) {
                    own[k.slice("settings.".length)] = v[0];
                }
            }
            setServerErrors(own);
        }
    };

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: "pages.admin.aiModels.versions.form.save",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<Values> onSubmit={handleSubmit} form={form}>
                    <Box display="flex" flexDirection="column" gap={2}>
                        {/* Взять настройки из существующей версии */}
                        <StyledTextField
                            select
                            size="small"
                            label={t("pages.admin.aiModels.versions.form.from")}
                            value={fromId}
                            helperText={t(
                                "pages.admin.aiModels.versions.form.fromHint",
                            )}
                            onChange={(e: { target: { value: string } }) =>
                                takeFrom(e.target.value)
                            }
                        >
                            <MenuItem value="">
                                <em>
                                    {t(
                                        "pages.admin.aiModels.versions.form.none",
                                    )}
                                </em>
                            </MenuItem>
                            {model.weights
                                .filter((w) => w.id !== version?.id)
                                .map((w) => (
                                    <MenuItem key={w.id} value={w.id}>
                                        {w.label}
                                    </MenuItem>
                                ))}
                        </StyledTextField>

                        <FormTextField<Values>
                            name="label"
                            label="pages.admin.aiModels.versions.form.label"
                            autoComplete="off"
                        />
                        <FormTextField<Values>
                            name="description"
                            label="pages.admin.aiModels.versions.form.description"
                            multiline
                            minRows={2}
                            helperText={t(
                                "pages.admin.aiModels.versions.form.descriptionHint",
                            )}
                        />

                        {/* Файлы по слотам-загрузчикам шаблона */}
                        <Box display="flex" flexDirection="column" gap={1.5}>
                            <Box>
                                <StyledTypography
                                    variant="subtitle2"
                                    fontWeight={700}
                                >
                                    {t(
                                        "pages.admin.aiModels.versions.form.files",
                                    )}
                                </StyledTypography>
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {isMain
                                        ? t(
                                              "pages.admin.aiModels.versions.form.filesMain",
                                          )
                                        : t(
                                              "pages.admin.aiModels.versions.form.filesHint",
                                              { label: base?.label ?? "" },
                                          )}
                                </StyledTypography>
                            </Box>
                            {model.slots
                                .filter((slot) => slot.required)
                                .map((slot) => (
                                    <SlotFileField
                                        key={slot.name}
                                        model={model}
                                        slot={slot}
                                        required
                                        fallback=""
                                    />
                                ))}
                            {model.slots.some((slot) => !slot.required) && (
                                <Box>
                                    <StyledButton
                                        size="small"
                                        variant="text"
                                        endIcon={
                                            more ? (
                                                <ExpandLessIcon />
                                            ) : (
                                                <ExpandMoreIcon />
                                            )
                                        }
                                        onClick={() => setMore((m) => !m)}
                                    >
                                        {t(
                                            "pages.admin.aiModels.versions.form.more",
                                        )}
                                    </StyledButton>
                                </Box>
                            )}
                            <Collapse in={more} unmountOnExit={false}>
                                <Box
                                    display="flex"
                                    flexDirection="column"
                                    gap={1.5}
                                >
                                    {model.slots
                                        .filter((slot) => !slot.required)
                                        .map((slot) => (
                                            <SlotFileField
                                                key={slot.name}
                                                model={model}
                                                slot={slot}
                                                required={isMain}
                                                fallback={
                                                    isMain
                                                        ? ""
                                                        : (base?.slotFiles[
                                                              slot.name
                                                          ] ?? "")
                                                }
                                            />
                                        ))}
                                </Box>
                            </Collapse>
                        </Box>

                        {/* Свои стандартные значения и границы */}
                        <Box display="flex" flexDirection="column" gap={1}>
                            <Box>
                                <StyledTypography
                                    variant="subtitle2"
                                    fontWeight={700}
                                >
                                    {t(
                                        "pages.admin.aiModels.versions.form.settings",
                                    )}
                                </StyledTypography>
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {t(
                                        "pages.admin.aiModels.versions.form.settingsHint",
                                    )}
                                </StyledTypography>
                            </Box>
                            {defs.map((def) => (
                                <SettingRowField
                                    key={def.key}
                                    model={model}
                                    def={def}
                                    row={rows[def.key]!}
                                    error={
                                        rowError(def, rows[def.key]!) ??
                                        serverErrors[def.key] ??
                                        null
                                    }
                                    onChange={(patch) => setRow(def.key, patch)}
                                    onReset={() =>
                                        setRow(
                                            def.key,
                                            rowsFrom(model)[def.key]!,
                                        )
                                    }
                                />
                            ))}
                        </Box>

                        <FormTextField<Values>
                            name="sourceUrl"
                            label="pages.admin.aiModels.versions.form.sourceUrl"
                            autoComplete="off"
                        />

                        <FormAlert />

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
                                type="submit"
                                variant="contained"
                                disabled={rowsInvalid}
                                loading={form.formState.isSubmitting}
                            >
                                {t("pages.admin.aiModels.versions.form.save")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}

/** Файл слота: из папки ComfyUI или вписать самому; пусто — как у версии по умолчанию */
function SlotFileField({
    model,
    slot,
    required,
    fallback,
}: {
    model: AiModelDto;
    slot: AiModelSlotDto;
    /** Обязателен (файл модели; у основной версии — все) */
    required: boolean;
    /** Пустое поле — этот файл (основной версии) */
    fallback: string;
}) {
    const t = useTranslations();
    const files = useModelVersionFiles(model.id, slot.name, true);
    const entries = files.data?.files ?? null;
    const list = entries?.map((f) => f.name) ?? null;
    const byName = new Map((entries ?? []).map((f) => [normalize(f.name), f]));
    const known = new Set(byName.keys());

    return (
        <FieldControll<Values> name={`files.${slot.name}`}>
            {({ field, fieldState }) => {
                const value = String(field.value ?? "");
                const missing =
                    !!list && !!value.trim() && !known.has(normalize(value));
                return (
                    <Box display="flex" flexDirection="column" gap={0.75}>
                        <Autocomplete<string, false, false, true>
                            freeSolo
                            options={list ?? []}
                            loading={files.isPending}
                            value={value}
                            inputValue={value}
                            onInputChange={(_, v) => field.onChange(v)}
                            onChange={(_, v) =>
                                field.onChange(typeof v === "string" ? v : "")
                            }
                            renderOption={(optionProps, option) => {
                                const { key, ...rest } =
                                    optionProps as typeof optionProps & {
                                        key: string;
                                    };
                                return (
                                    <li key={key} {...rest}>
                                        <ComfyFileOption
                                            file={
                                                byName.get(
                                                    normalize(option),
                                                ) ?? {
                                                    name: option,
                                                    path: null,
                                                    size: null,
                                                }
                                            }
                                        />
                                    </li>
                                );
                            }}
                            renderInput={(params) => (
                                <StyledTextField
                                    {...params}
                                    size="small"
                                    label={`${t(
                                        `pages.admin.aiModels.versions.form.slot.${slot.name}`,
                                    )} · ${slot.folder}${
                                        required
                                            ? ` · ${t("pages.admin.aiModels.versions.form.required")}`
                                            : ""
                                    }`}
                                    placeholder={fallback}
                                    error={!!fieldState.error}
                                    helperText={
                                        fieldState.error?.message
                                            ? t(
                                                  fieldState.error
                                                      .message as MessageKeyType,
                                              )
                                            : !required && fallback
                                              ? t(
                                                    "pages.admin.aiModels.versions.form.slotFallback",
                                                    { file: fallback },
                                                )
                                              : undefined
                                    }
                                    sx={{
                                        "& input": { fontFamily: "monospace" },
                                    }}
                                />
                            )}
                        />
                        <ComfyFilePath file={byName.get(normalize(value))} />
                        {files.data && files.data.files === null && (
                            <StyledAlert severity="warning">
                                {t(
                                    "pages.admin.aiModels.versions.form.filesOffline",
                                )}
                            </StyledAlert>
                        )}
                        {missing && (
                            <StyledAlert severity="info">
                                {t(
                                    "pages.admin.aiModels.versions.form.fileMissing",
                                )}
                            </StyledAlert>
                        )}
                    </Box>
                );
            }}
        </FieldControll>
    );
}

/** Строка настройки версии: есть ли у версии, стандартное значение, границы */
function SettingRowField({
    model,
    def,
    row,
    error,
    onChange,
    onReset,
}: {
    model: AiModelDto;
    def: AiModelSettingDto;
    row: SettingRow;
    error: string | null;
    onChange: (patch: Partial<SettingRow>) => void;
    onReset: () => void;
}) {
    const t = useTranslations();
    const label = t(`pages.admin.aiModels.settings.${def.key}.label` as never);
    const base = rowsFrom(model)[def.key]!;
    const own =
        row.enabled !== base.enabled ||
        String(row.value) !== String(base.value) ||
        row.min !== base.min ||
        row.max !== base.max;

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                flexDirection: "column",
                gap: 1,
                p: 1.25,
                borderRadius: 2,
                border: "1px solid",
                borderColor: error
                    ? theme.palette.error.main
                    : own
                      ? alpha(theme.palette.primary.main, 0.6)
                      : "divider",
                opacity: row.enabled ? 1 : 0.7,
            })}
        >
            <Box display="flex" alignItems="center" gap={0.75} flexWrap="wrap">
                <StyledTypography variant="subtitle2" fontWeight={700}>
                    {label}
                </StyledTypography>
                <InfoPopover
                    title={label}
                    text={t(
                        `pages.admin.aiModels.settings.${def.key}.hint` as never,
                    )}
                />
                <Box flex={1} />
                {own && (
                    <StyledButton size="small" variant="text" onClick={onReset}>
                        {t("pages.admin.aiModels.versions.form.reset")}
                    </StyledButton>
                )}
                <Box display="flex" alignItems="center">
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.aiModels.versions.form.enabled")}
                    </StyledTypography>
                    <Switch
                        size="small"
                        checked={row.enabled}
                        onChange={(_, enabled) => onChange({ enabled })}
                    />
                </Box>
            </Box>

            {row.enabled && (
                <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
                    {def.kind === "boolean" ? (
                        <Box display="flex" alignItems="center" gap={1}>
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                            >
                                {t(
                                    "pages.admin.aiModels.versions.form.default",
                                )}
                            </StyledTypography>
                            <Switch
                                size="small"
                                checked={row.value === true}
                                onChange={(_, v) => onChange({ value: v })}
                            />
                            <StyledTypography variant="body2">
                                {t(
                                    row.value === true
                                        ? "pages.admin.aiModels.params.on"
                                        : "pages.admin.aiModels.params.off",
                                )}
                            </StyledTypography>
                        </Box>
                    ) : def.kind === "select" ? (
                        <StyledTextField
                            select
                            size="small"
                            label={t(
                                "pages.admin.aiModels.versions.form.default",
                            )}
                            value={String(row.value)}
                            onChange={(e: { target: { value: string } }) =>
                                onChange({ value: e.target.value })
                            }
                            sx={{ minWidth: 200 }}
                        >
                            {(def.options ?? []).map((o) => (
                                <MenuItem key={o} value={o}>
                                    {o}
                                </MenuItem>
                            ))}
                        </StyledTextField>
                    ) : (
                        (["value", "min", "max"] as const).map((field) => (
                            <StyledTextField
                                key={field}
                                size="small"
                                type="number"
                                label={t(
                                    `pages.admin.aiModels.versions.form.${field === "value" ? "default" : field}`,
                                )}
                                value={String(row[field])}
                                onChange={(e: { target: { value: string } }) =>
                                    onChange({ [field]: e.target.value })
                                }
                                slotProps={{
                                    htmlInput: { step: def.step ?? 1 },
                                }}
                                sx={{ width: 130 }}
                            />
                        ))
                    )}
                </Box>
            )}
            {error && (
                <StyledTypography variant="caption" color="error.main">
                    {t(error as MessageKeyType)}
                </StyledTypography>
            )}
        </Box>
    );
}
