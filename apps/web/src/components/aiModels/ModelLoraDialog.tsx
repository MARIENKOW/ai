"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import {
    Autocomplete,
    Box,
    DialogContent,
    DialogTitle,
    Slider,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { ModelLoraDto } from "@myorg/shared/dto";
import {
    LORA_STRENGTH_DEFAULT,
    LORA_STRENGTH_MAX,
    LORA_STRENGTH_MIN,
    MODEL_LORA_TRIGGERS_MAX,
    SaveModelLoraDtoInput,
    SaveModelLoraSchema,
} from "@myorg/shared/form";
import { MessageKeyType } from "@myorg/shared/i18n";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTextField } from "@/components/ui/StyledTextField";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledAlert } from "@/components/ui/StyledAlert";
import FormProvider from "@/components/wrappers/form/FormProvider";
import Form, { CustomSubmitHandler } from "@/components/wrappers/form/Form";
import { FormConfigProvider } from "@/components/wrappers/form/FormConfigProvider";
import FieldControll from "@/components/wrappers/form/FieldControll";
import FormTextField from "@/components/features/form/fields/controlled/FormTextField";
import FormAlert from "@/components/features/form/FormAlert";
import useForm from "@/hooks/useForm";
import {
    useModelLoraFiles,
    useSaveModelLora,
} from "@/hooks/tanstack/useAiModels";
import { errorFormHandlerWithAlert } from "@/helpers/error/error.handler.helper";
import {
    ComfyFileOption,
    ComfyFilePath,
    normalizeComfyFile,
} from "@/components/aiModels/comfyFiles";

/** Триггер-слова — отдельным списком в состоянии окна (пустые строки не отправляем) */
type Values = Omit<SaveModelLoraDtoInput, "triggers">;
interface TriggerRow {
    word: string;
    note: string;
}

/** «папка\\file_name.safetensors» → «file name» — название по умолчанию */
const nameFromFile = (file: string): string =>
    (file.split(/[\\/]/).pop() ?? file)
        .replace(/\.(safetensors|ckpt|pt|bin)$/i, "")
        .replace(/[_-]+/g, " ")
        .trim();

const normalize = normalizeComfyFile;

interface Props {
    modelId: string;
    family: string;
    open: boolean;
    /** Есть — правка, нет — добавление */
    lora?: ModelLoraDto;
    /** Уже добавленные в семейство — в списке файлов помечены */
    taken: string[];
    onClose: () => void;
}

/** «Добавить LoRA» / «Изменить LoRA»: файл (из ComfyUI или вписать), описание, сила, слова */
export function ModelLoraDialog(props: Props) {
    const t = useTranslations();
    return (
        <StyledDialog
            open={props.open}
            onClose={props.onClose}
            fullWidth
            maxWidth="sm"
        >
            <DialogTitle sx={{ pb: 1 }}>
                {t(
                    props.lora
                        ? "pages.admin.aiModels.loras.edit"
                        : "pages.admin.aiModels.loras.add",
                )}
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                {props.open && (
                    <ModelLoraForm key={props.lora?.id ?? "new"} {...props} />
                )}
            </DialogContent>
        </StyledDialog>
    );
}

function ModelLoraForm({ modelId, family, lora, taken, onClose }: Props) {
    const t = useTranslations();
    const save = useSaveModelLora(modelId, family);
    const files = useModelLoraFiles(modelId, true);
    const [triggers, setTriggers] = useState<TriggerRow[]>(
        lora?.triggers.map((tr) => ({ word: tr.word, note: tr.note ?? "" })) ??
            [],
    );

    const form = useForm<Values>({
        resolver: zodResolver(
            SaveModelLoraSchema.omit({ triggers: true }),
        ) as never,
        defaultValues: {
            file: lora?.file ?? "",
            name: lora?.name ?? "",
            note: lora?.note ?? "",
            strength: lora?.strength ?? LORA_STRENGTH_DEFAULT,
            sourceUrl: lora?.sourceUrl ?? "",
        },
    });

    const file = useWatch({ control: form.control, name: "file" }) ?? "";
    const entries = files.data?.files ?? null;
    const list = entries?.map((f) => f.name) ?? null;
    const byName = new Map((entries ?? []).map((f) => [normalize(f.name), f]));
    const known = new Set(byName.keys());
    const takenSet = new Set(taken.filter((f) => f !== lora?.file));
    // Вписали имя, которого нет в ComfyUI — сохранить можно, но предупреждаем
    const missing = !!list && !!file.trim() && !known.has(normalize(file));

    /** Выбрали / вписали файл: название подставляем, пока его не меняли руками */
    const setFile = (value: string) => {
        form.setValue("file", value, {
            shouldDirty: true,
            shouldValidate: true,
        });
        if (!form.getFieldState("name").isDirty && value) {
            form.setValue("name", nameFromFile(value), {
                shouldValidate: true,
            });
        }
    };

    const handleSubmit: CustomSubmitHandler<Values> = async (
        values,
        { setError },
    ) => {
        try {
            await save.mutateAsync({
                loraId: lora?.id,
                body: {
                    ...values,
                    triggers: triggers
                        .filter((tr) => tr.word.trim())
                        .map((tr) => ({
                            word: tr.word.trim(),
                            note: tr.note.trim() || undefined,
                        })),
                },
            });
            onClose();
        } catch (error) {
            errorFormHandlerWithAlert({
                error,
                t,
                formValues: values,
                setError,
            });
        }
    };

    return (
        <FormConfigProvider
            value={{
                fields: { variant: "outlined" },
                submit: {
                    variant: "contained",
                    text: "pages.admin.aiModels.loras.form.save",
                },
            }}
        >
            <FormProvider form={form}>
                <Form<Values> onSubmit={handleSubmit} form={form}>
                    <Box display="flex" flexDirection="column" gap={2}>
                        {/* Файл: из списка ComfyUI или вписать самому */}
                        <FieldControll<Values> name="file">
                            {({ field, fieldState }) => (
                                <Autocomplete<string, false, false, true>
                                    freeSolo
                                    options={list ?? []}
                                    loading={files.isPending}
                                    value={String(field.value ?? "")}
                                    inputValue={String(field.value ?? "")}
                                    onInputChange={(_, value) => setFile(value)}
                                    onChange={(_, value) =>
                                        setFile(
                                            typeof value === "string"
                                                ? value
                                                : "",
                                        )
                                    }
                                    getOptionDisabled={(option) =>
                                        takenSet.has(normalize(option))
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
                                                    note={
                                                        takenSet.has(
                                                            normalize(option),
                                                        )
                                                            ? t(
                                                                  "pages.admin.aiModels.loras.form.added",
                                                              )
                                                            : undefined
                                                    }
                                                />
                                            </li>
                                        );
                                    }}
                                    renderInput={(params) => (
                                        <StyledTextField
                                            {...params}
                                            label={t(
                                                "pages.admin.aiModels.loras.form.file",
                                            )}
                                            error={!!fieldState.error}
                                            helperText={
                                                fieldState.error?.message
                                                    ? t(
                                                          fieldState.error
                                                              .message as MessageKeyType,
                                                      )
                                                    : t(
                                                          "pages.admin.aiModels.loras.form.fileHint",
                                                      )
                                            }
                                            sx={{
                                                "& input": {
                                                    fontFamily: "monospace",
                                                },
                                            }}
                                        />
                                    )}
                                />
                            )}
                        </FieldControll>
                        <ComfyFilePath file={byName.get(normalize(file))} />
                        {files.data && files.data.files === null && (
                            <StyledAlert severity="warning">
                                {t(
                                    "pages.admin.aiModels.loras.form.filesOffline",
                                )}
                            </StyledAlert>
                        )}
                        {missing && (
                            <StyledAlert severity="info">
                                {t(
                                    "pages.admin.aiModels.loras.form.fileMissing",
                                )}
                            </StyledAlert>
                        )}

                        <FormTextField<Values>
                            name="name"
                            label="pages.admin.aiModels.loras.form.name"
                            autoComplete="off"
                        />

                        {/* Сила по умолчанию */}
                        <FieldControll<Values> name="strength">
                            {({ field }) => (
                                <Box>
                                    <Box
                                        display="flex"
                                        justifyContent="space-between"
                                    >
                                        <StyledTypography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={600}
                                        >
                                            {t(
                                                "pages.admin.aiModels.loras.form.strength",
                                            )}
                                        </StyledTypography>
                                        <StyledTypography
                                            variant="caption"
                                            fontWeight={700}
                                        >
                                            {Number(field.value ?? 0).toFixed(
                                                2,
                                            )}
                                        </StyledTypography>
                                    </Box>
                                    <Slider
                                        min={LORA_STRENGTH_MIN}
                                        max={LORA_STRENGTH_MAX}
                                        step={0.05}
                                        value={Number(field.value ?? 0)}
                                        onChange={(_, v) =>
                                            field.onChange(v as number)
                                        }
                                        size="small"
                                    />
                                    <StyledTypography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {t(
                                            "pages.admin.aiModels.loras.form.strengthHint",
                                        )}
                                    </StyledTypography>
                                </Box>
                            )}
                        </FieldControll>

                        {/* Триггер-слова: слово + что значит */}
                        <Box display="flex" flexDirection="column" gap={1}>
                            <Box>
                                <StyledTypography
                                    variant="subtitle2"
                                    fontWeight={700}
                                >
                                    {t(
                                        "pages.admin.aiModels.loras.form.triggers",
                                    )}
                                </StyledTypography>
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {t(
                                        "pages.admin.aiModels.loras.form.triggersHint",
                                    )}
                                </StyledTypography>
                            </Box>
                            {triggers.map((row, i) => (
                                <Box
                                    key={i}
                                    display="flex"
                                    gap={1}
                                    alignItems="flex-start"
                                    flexDirection={{ xs: "column", sm: "row" }}
                                >
                                    <StyledTextField
                                        size="small"
                                        label={t(
                                            "pages.admin.aiModels.loras.form.trigger",
                                        )}
                                        value={row.word}
                                        onChange={(e: {
                                            target: { value: string };
                                        }) =>
                                            setTriggers((list) =>
                                                list.map((r, j) =>
                                                    j === i
                                                        ? {
                                                              ...r,
                                                              word: e.target
                                                                  .value,
                                                          }
                                                        : r,
                                                ),
                                            )
                                        }
                                        slotProps={{
                                            htmlInput: {
                                                style: {
                                                    fontFamily: "monospace",
                                                },
                                            },
                                        }}
                                        sx={{ flex: 1, width: "100%" }}
                                    />
                                    <Box
                                        display="flex"
                                        gap={1}
                                        flex={2}
                                        width="100%"
                                    >
                                        <StyledTextField
                                            size="small"
                                            fullWidth
                                            label={t(
                                                "pages.admin.aiModels.loras.form.triggerNote",
                                            )}
                                            value={row.note}
                                            onChange={(e: {
                                                target: { value: string };
                                            }) =>
                                                setTriggers((list) =>
                                                    list.map((r, j) =>
                                                        j === i
                                                            ? {
                                                                  ...r,
                                                                  note: e.target
                                                                      .value,
                                                              }
                                                            : r,
                                                    ),
                                                )
                                            }
                                        />
                                        <StyledTooltip
                                            title={t(
                                                "pages.admin.aiModels.loras.form.removeTrigger",
                                            )}
                                            placement="top"
                                        >
                                            <span>
                                                <StyledIconButton
                                                    size="small"
                                                    onClick={() =>
                                                        setTriggers((list) =>
                                                            list.filter(
                                                                (_, j) =>
                                                                    j !== i,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    <CloseIcon fontSize="small" />
                                                </StyledIconButton>
                                            </span>
                                        </StyledTooltip>
                                    </Box>
                                </Box>
                            ))}
                            {triggers.length < MODEL_LORA_TRIGGERS_MAX && (
                                <Box>
                                    <StyledButton
                                        size="small"
                                        startIcon={<AddIcon />}
                                        onClick={() =>
                                            setTriggers((list) => [
                                                ...list,
                                                { word: "", note: "" },
                                            ])
                                        }
                                    >
                                        {t(
                                            "pages.admin.aiModels.loras.form.addTrigger",
                                        )}
                                    </StyledButton>
                                </Box>
                            )}
                        </Box>

                        <FormTextField<Values>
                            name="note"
                            label="pages.admin.aiModels.loras.form.note"
                            multiline
                            minRows={2}
                            helperText={t("form.optional")}
                        />
                        <FormTextField<Values>
                            name="sourceUrl"
                            label="pages.admin.aiModels.loras.form.sourceUrl"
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
                                loading={form.formState.isSubmitting}
                            >
                                {t("pages.admin.aiModels.loras.form.save")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Form>
            </FormProvider>
        </FormConfigProvider>
    );
}
