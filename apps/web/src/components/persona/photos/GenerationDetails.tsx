"use client";

import { ReactNode, useState } from "react";
import { Box, Collapse } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import CheckIcon from "@mui/icons-material/Check";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useTranslations } from "next-intl";
import {
    AI_MODEL_SETTING_KEYS,
    DatasetImageDto,
    DatasetImageGenerationDto,
    GenerationLoraDto,
} from "@myorg/shared/dto";
import { GenerationLaunch } from "@/components/persona/photos/useDatasetGenerations";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledButton } from "@/components/ui/StyledButton";
import { formatSettingValue } from "@/components/aiModels/settingValue";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { copyText } from "@/utils/clipboard/copyText";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

/** Что показываем: у готового фото — всё; у запуска (фото ещё нет) — без seed и полного промпта */
interface Shown {
    prompt: string;
    fullPrompt: string | null;
    negativePrompt: string | null;
    modelId: string;
    seed: number | null;
    /** null — у «Дополнить» до готового фото: размер как у первого фото-образца */
    width: number | null;
    height: number | null;
    referenceIds: string[];
    config: DatasetImageGenerationDto["config"];
    loras: GenerationLoraDto[];
}

/**
 * Как сделано фото (просмотр фото): промпт с копированием (и полный — как ушёл в модель),
 * негатив, LoRA с силой, модель и версия весов, размер, seed и все настройки запуска.
 * С launch — то же для запуска, у которого фото ещё нет (ⓘ в шторке генераций)
 */
export function GenerationDetails({
    generation,
    launch,
    source,
    images,
    onOpenImage,
}: {
    source: DatasetImageDto["source"];
    /** Фото набора — миниатюры референсов «Дополнить» */
    images: DatasetImageDto[];
    onOpenImage: (id: string) => void;
} & (
    | { generation: DatasetImageGenerationDto; launch?: never }
    | { launch: GenerationLaunch; generation?: never }
)) {
    const t = useTranslations();
    const { data } = useAvailableAiModels();
    const g: Shown = launch
        ? { ...launch, fullPrompt: null, seed: null }
        : generation!;
    const model = data?.models.find((m) => m.id === g.modelId);
    // Полный промпт — только у готового фото (у запуска его собирает сервер)
    const showFullPrompt =
        g.fullPrompt !== null && g.fullPrompt.trim() !== g.prompt.trim();
    const augmented = source === "AUGMENTED";
    const [full, setFull] = useState(false);
    const weights =
        typeof g.config.weights === "string"
            ? (model?.weights.find((w) => w.id === g.config.weights)?.label ??
              g.config.weights)
            : null;

    // Параметры запуска: модель, версия, размер, seed, затем настройки модели
    const rows: [string, ReactNode][] = [
        [
            t("pages.admin.personas.photos.generate.info.model"),
            model?.name ?? g.modelId,
        ],
        ...(weights
            ? [
                  [
                      t("pages.admin.aiModels.settings.weights.label" as never),
                      weights,
                  ] as [string, ReactNode],
              ]
            : []),
        [
            t("pages.admin.personas.photos.generate.info.size"),
            g.width && g.height
                ? `${g.width}×${g.height}`
                : t(
                      "pages.admin.personas.photos.generate.info.sizeByReference",
                  ),
        ],
        [
            t("pages.admin.personas.photos.generate.info.seed"),
            g.seed !== null ? (
                <CopyValue key="seed" value={String(g.seed)} />
            ) : (
                <Box
                    key="seed"
                    component="span"
                    sx={{ color: "text.secondary", fontWeight: 400 }}
                >
                    {t("pages.admin.personas.photos.generate.info.seedLater")}
                </Box>
            ),
        ],
        ...AI_MODEL_SETTING_KEYS.filter(
            (k) => k !== "weights" && g.config[k] !== undefined,
        ).map(
            (k) =>
                [
                    t(`pages.admin.aiModels.settings.${k}.label` as never),
                    formatSettingValue(model, k, g.config[k]!, t as never),
                ] as [string, ReactNode],
        ),
    ];

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",
                borderColor: alpha(theme.palette.primary.main, 0.3),
                bgcolor: alpha(theme.palette.primary.main, 0.05),
            })}
        >
            {/* Заголовок */}
            <Box
                display="flex"
                alignItems="center"
                gap={0.75}
                color="primary.main"
            >
                {augmented ? (
                    <AutoFixHighIcon sx={{ fontSize: 18 }} />
                ) : (
                    <AutoAwesomeIcon sx={{ fontSize: 18 }} />
                )}
                <StyledTypography variant="subtitle2" fontWeight={700}>
                    {t(
                        launch
                            ? "pages.admin.personas.photos.generate.info.launchTitle"
                            : augmented
                              ? "pages.admin.personas.photos.augment.augmented"
                              : "pages.admin.personas.photos.generate.generated",
                    )}
                </StyledTypography>
            </Box>

            {g.referenceIds.length > 0 && (
                <ReferenceThumbs
                    ids={g.referenceIds}
                    images={images}
                    onOpen={onOpenImage}
                />
            )}

            {/* Промпт */}
            <TextBlock
                label={t("pages.admin.personas.photos.generate.promptLabel")}
                text={g.prompt}
            />
            {showFullPrompt && (
                <Box display="flex" flexDirection="column" gap={0.5}>
                    <Box>
                        <StyledButton
                            size="small"
                            variant="text"
                            endIcon={
                                full ? <ExpandLessIcon /> : <ExpandMoreIcon />
                            }
                            onClick={() => setFull((f) => !f)}
                            sx={{ px: 0.5, minWidth: 0 }}
                        >
                            {t(
                                "pages.admin.personas.photos.generate.info.fullPrompt",
                            )}
                        </StyledButton>
                    </Box>
                    <Collapse in={full}>
                        <TextBlock
                            label={t(
                                "pages.admin.personas.photos.generate.info.fullPromptHint",
                            )}
                            text={g.fullPrompt ?? ""}
                            muted
                        />
                    </Collapse>
                </Box>
            )}
            {g.negativePrompt && (
                <TextBlock
                    label={t("pages.admin.personas.photos.generate.negative")}
                    text={g.negativePrompt}
                />
            )}

            {/* LoRA */}
            <Section
                title={t("pages.admin.personas.photos.generate.info.loras")}
            >
                {g.loras.length === 0 ? (
                    <StyledTypography variant="body2" color="text.secondary">
                        {t("pages.admin.personas.photos.generate.info.noLoras")}
                    </StyledTypography>
                ) : (
                    <Box display="flex" flexDirection="column" gap={0.75}>
                        {g.loras.map((l) => (
                            <LoraRow key={`${l.kind}:${l.id}`} lora={l} />
                        ))}
                    </Box>
                )}
            </Section>

            {/* Настройки */}
            <Section
                title={t("pages.admin.personas.photos.generate.info.settings")}
            >
                <Box
                    component="dl"
                    sx={{
                        m: 0,
                        display: "grid",
                        gridTemplateColumns: "auto 1fr",
                        columnGap: 1.5,
                        rowGap: 0.5,
                        alignItems: "baseline",
                    }}
                >
                    {rows.map(([label, value]) => (
                        <Box key={label} display="contents">
                            <Box component="dt" m={0}>
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {label}
                                </StyledTypography>
                            </Box>
                            <Box component="dd" m={0}>
                                <StyledTypography
                                    variant="body2"
                                    fontWeight={600}
                                    sx={{ wordBreak: "break-word" }}
                                >
                                    {value}
                                </StyledTypography>
                            </Box>
                        </Box>
                    ))}
                </Box>
            </Section>
        </Box>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <Box display="flex" flexDirection="column" gap={0.75}>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ textTransform: "uppercase", letterSpacing: 0.6 }}
            >
                {title}
            </StyledTypography>
            {children}
        </Box>
    );
}

/** Текст (промпт / негатив) в рамке с кнопкой «Скопировать» */
function TextBlock({
    label,
    text,
    muted = false,
}: {
    label: string;
    text: string;
    muted?: boolean;
}) {
    return (
        <Box display="flex" flexDirection="column" gap={0.5}>
            <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
            >
                <StyledTypography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    sx={{ textTransform: "uppercase", letterSpacing: 0.6 }}
                >
                    {label}
                </StyledTypography>
                <CopyButton value={text} />
            </Box>
            <Box
                sx={(theme) => ({
                    p: 1,
                    borderRadius: 1.5,
                    // Чуть темнее панели — светлый текст читается в любой теме
                    bgcolor: alpha(theme.palette.common.black, 0.22),
                    border: "1px solid",
                    borderColor: "divider",
                    maxHeight: 220,
                    overflowY: "auto",
                })}
            >
                <StyledTypography
                    variant="body2"
                    color={muted ? "text.secondary" : "text.primary"}
                    sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                >
                    {text}
                </StyledTypography>
            </Box>
        </Box>
    );
}

/** Кнопка «Скопировать» (галочка на пару секунд) */
function CopyButton({ value }: { value: string }) {
    const t = useTranslations();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        if (!(await copyText(value))) return;
        setCopied(true);
        snackbarSuccess(t("pages.admin.personas.photos.generate.info.copied"));
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <StyledTooltip
            title={t("pages.admin.personas.photos.generate.info.copy")}
        >
            <StyledIconButton size="small" onClick={copy}>
                {copied ? (
                    <CheckIcon sx={{ fontSize: 16 }} color="success" />
                ) : (
                    <ContentCopyIcon sx={{ fontSize: 16 }} />
                )}
            </StyledIconButton>
        </StyledTooltip>
    );
}

/** Значение с копированием по клику (seed) */
function CopyValue({ value }: { value: string }) {
    return (
        <Box
            component="span"
            display="inline-flex"
            alignItems="center"
            gap={0.25}
        >
            <Box component="span" sx={{ fontFamily: "monospace" }}>
                {value}
            </Box>
            <CopyButton value={value} />
        </Box>
    );
}

/** LoRA: название, загруженная / обученная, сила, файл */
function LoraRow({ lora }: { lora: GenerationLoraDto }) {
    const t = useTranslations();
    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                gap: 0.25,
                p: 1,
                borderRadius: 1.5,
                border: "1px solid",
                borderColor: "divider",
            }}
        >
            <Box display="flex" alignItems="center" gap={0.75} flexWrap="wrap">
                <StyledTypography
                    variant="body2"
                    fontWeight={700}
                    sx={{ wordBreak: "break-word" }}
                >
                    {lora.name}
                </StyledTypography>
                <StyledChip
                    size="small"
                    variant="outlined"
                    label={t(
                        lora.kind === "PERSONA"
                            ? "pages.admin.personas.photos.generate.info.loraPersona"
                            : "pages.admin.personas.photos.generate.info.loraModel",
                    )}
                />
                <Box flex={1} />
                <StyledChip
                    size="small"
                    color="primary"
                    label={t(
                        "pages.admin.personas.photos.generate.info.strength",
                        {
                            value: lora.strength.toFixed(2),
                        },
                    )}
                />
            </Box>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                sx={{ fontFamily: "monospace", overflowWrap: "anywhere" }}
            >
                {lora.file}
            </StyledTypography>
        </Box>
    );
}

/** «Дополнено по фото»: миниатюры референсов (удалённые — просто счётчиком), клик — открыть */
function ReferenceThumbs({
    ids,
    images,
    onOpen,
}: {
    ids: string[];
    images: DatasetImageDto[];
    onOpen: (id: string) => void;
}) {
    const t = useTranslations();
    const found = ids
        .map((id) => images.find((i) => i.id === id))
        .filter((i): i is DatasetImageDto => !!i);

    return (
        <Box display="flex" flexDirection="column" gap={0.5}>
            <StyledTypography variant="caption" color="text.secondary">
                {t("pages.admin.personas.photos.augment.byPhotos", {
                    count: ids.length,
                })}
            </StyledTypography>
            <Box display="flex" gap={0.75} flexWrap="wrap">
                {found.map((ref) => (
                    <Box
                        key={ref.id}
                        component="img"
                        src={(ref.train ?? ref.original).url}
                        alt=""
                        onClick={() => onOpen(ref.id)}
                        sx={{
                            width: 48,
                            height: 48,
                            objectFit: "cover",
                            borderRadius: 1,
                            cursor: "pointer",
                        }}
                    />
                ))}
            </Box>
        </Box>
    );
}
