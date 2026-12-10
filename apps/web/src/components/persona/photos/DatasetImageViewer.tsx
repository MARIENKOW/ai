"use client";

import { useEffect, useState } from "react";
import { Box, Dialog, TextField, useMediaQuery, useTheme } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import SubjectIcon from "@mui/icons-material/Subject";
import { useTranslations } from "next-intl";
import { DatasetImageCaptionMetaDto, DatasetImageDto } from "@myorg/shared/dto";
import { AiModelConfigLine } from "@/components/aiModels/AiModelConfigLine";
import { smartDate } from "@myorg/shared/utils";
import { DATASET_CAPTION_MAX_LENGTH } from "@myorg/shared/form";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { ClientDate } from "@/components/common/ClientDate";
import { DescribePanel } from "@/components/persona/photos/DescribePanel";
import { GenerationDetails } from "@/components/persona/photos/GenerationDetails";
import {
    PendingTile,
    PendingTileState,
} from "@/components/persona/photos/PendingTile";
import {
    GenerationItem,
    GenerationLaunch,
} from "@/components/persona/photos/useDatasetGenerations";
import { useSkipTaskItem } from "@/hooks/tanstack/useTasks";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { useConfirm } from "@/hooks/useConfirm";
import {
    useDeleteDatasetImages,
    useUpdateCaption,
} from "@/hooks/tanstack/useDatasetMutations";

/** Ещё не готовое фото генерации: в просмотре — заглушка с прогрессом и настройками запуска */
export interface PendingSlide {
    item: GenerationItem;
    launch: GenerationLaunch | null;
    source: "GENERATED" | "AUGMENTED";
    /** Пропорции будущего фото (ширина / высота) */
    aspectRatio: number;
    /** «Отменить это фото» — как ✕ на плитке (нельзя, пока сохраняется или уже отменяют всё) */
    canCancel: boolean;
}

interface Props {
    personaId: string;
    datasetId: string;
    images: DatasetImageDto[];
    /** Заготовки идущих генераций — после фото, в том же порядке, что в сетке */
    pending?: PendingSlide[];
    /** «Сначала новые»: заготовки — перед фото (как в сетке) */
    pendingFirst?: boolean;
    /** Кнопка «Переместить в…» для текущего фото */
    renderMove?: (image: DatasetImageDto) => React.ReactNode;
    /** «Сгенерировать по описанию» из «Описать фото» */
    onGenerateFrom?: (prompt: string) => void;
    index: number | null;
    onIndexChange: (index: number | null) => void;
    /**
     * «Общая папка»: фото без персоны — без подписи и «Описать фото»; удаляет папка
     * (нет — фото набора: подпись, описание, удаление из набора)
     */
    shared?: { onDelete: (id: string) => void; deleting: boolean };
}

const navButtonSx = {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    bgcolor: "rgba(0,0,0,0.45)",
    color: "#fff",
    "&:hover": { bgcolor: "rgba(0,0,0,0.65)" },
} as const;

/**
 * Просмотр фото крупно: стрелки ← →, подпись, размеры, удаление.
 * Заготовка генерации — тот же просмотр: заглушка с прогрессом и настройками запуска
 */
export function DatasetImageViewer({
    personaId,
    datasetId,
    images,
    pending = [],
    pendingFirst = false,
    renderMove,
    onGenerateFrom,
    index,
    onIndexChange,
    shared,
}: Props) {
    const t = useTranslations();
    const theme = useTheme();
    const mobile = useMediaQuery(theme.breakpoints.down("md"));
    const { confirm, confirmDialog } = useConfirm();
    const caption = useUpdateCaption(personaId, datasetId);
    const remove = useDeleteDatasetImages(personaId, datasetId);

    // Фото и заготовки — в том же порядке, что в сетке
    const total = images.length + pending.length;
    const imagesFrom = pendingFirst ? pending.length : 0;
    const pendingFrom = pendingFirst ? 0 : images.length;
    const image =
        index !== null && index >= imagesFrom
            ? images[index - imagesFrom]
            : undefined;
    const slide =
        index !== null && index >= pendingFrom
            ? pending[index - pendingFrom]
            : undefined;
    // Открыть фото набора по id (миниатюры фото-образцов)
    const openById = (id: string) => {
        const i = images.findIndex((x) => x.id === id);
        if (i >= 0) onIndexChange(i + imagesFrom);
    };

    // Фото удалили (заготовку отменили) — закрываем или сдвигаемся на соседнее
    useEffect(() => {
        if (index !== null && !image && !slide) {
            onIndexChange(total ? Math.min(index, total - 1) : null);
        }
    }, [index, image, slide, total, onIndexChange]);

    const go = (delta: number) => {
        if (index === null || total === 0) return;
        onIndexChange((index + delta + total) % total);
    };

    useEffect(() => {
        if (index === null) return;
        const onKey = (e: KeyboardEvent) => {
            // Стрелки в поле подписи двигают курсор, а не фото
            if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
            if (e.key === "ArrowLeft") go(-1);
            if (e.key === "ArrowRight") go(1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    if (!image && !slide) return confirmDialog;

    const handleDelete = async () => {
        if (!image) return;
        const ok = await confirm({
            title: t("pages.admin.personas.photos.viewer.deleteTitle"),
        });
        if (!ok) return;
        if (shared) shared.onDelete(image.id);
        else remove.mutate([image.id]);
    };

    return (
        <>
            {confirmDialog}
            <Dialog
                open
                onClose={() => onIndexChange(null)}
                fullScreen={mobile}
                maxWidth="lg"
                fullWidth
                slotProps={{ paper: { sx: { overflow: "hidden" } } }}
            >
                <Box
                    display="flex"
                    flexDirection={{ xs: "column", md: "row" }}
                    height={{ md: "80vh" }}
                >
                    {/* Фото */}
                    <Box
                        position="relative"
                        flex={1}
                        minHeight={{ xs: "50vh", md: 0 }}
                        bgcolor="#000"
                        display="grid"
                        sx={{ placeItems: "center" }}
                    >
                        {image ? (
                            <Box
                                component="img"
                                src={image.original.url}
                                alt=""
                                sx={{
                                    maxWidth: "100%",
                                    maxHeight: { xs: "50vh", md: "80vh" },
                                    objectFit: "contain",
                                    display: "block",
                                }}
                            />
                        ) : (
                            // Фото ещё нет — заглушка формы будущего фото: прогресс, шаг, очередь
                            <Box
                                sx={{
                                    width: {
                                        xs: `min(90%, calc(45vh * ${slide!.aspectRatio}))`,
                                        md: `min(90%, calc(72vh * ${slide!.aspectRatio}))`,
                                    },
                                }}
                            >
                                <PendingTile
                                    state={
                                        slide!.item.state as PendingTileState
                                    }
                                    progress={slide!.item.progress}
                                    step={slide!.item.step}
                                    steps={slide!.item.steps}
                                    waiting={slide!.item.waiting}
                                    aspectRatio={slide!.aspectRatio}
                                />
                            </Box>
                        )}
                        {total > 1 && (
                            <>
                                <StyledTooltip
                                    title={t(
                                        "pages.admin.personas.photos.viewer.prev",
                                    )}
                                >
                                    <StyledIconButton
                                        onClick={() => go(-1)}
                                        sx={{ ...navButtonSx, left: 8 }}
                                    >
                                        <ChevronLeftIcon />
                                    </StyledIconButton>
                                </StyledTooltip>
                                <StyledTooltip
                                    title={t(
                                        "pages.admin.personas.photos.viewer.next",
                                    )}
                                >
                                    <StyledIconButton
                                        onClick={() => go(1)}
                                        sx={{ ...navButtonSx, right: 8 }}
                                    >
                                        <ChevronRightIcon />
                                    </StyledIconButton>
                                </StyledTooltip>
                            </>
                        )}
                    </Box>

                    {/* Панель справа */}
                    <Box
                        width={{ xs: "100%", md: 400 }}
                        flexShrink={0}
                        display="flex"
                        flexDirection="column"
                        gap={2}
                        p={2}
                        sx={{ overflowY: "auto" }}
                    >
                        <Box
                            display="flex"
                            alignItems="center"
                            justifyContent="space-between"
                        >
                            <StyledTypography
                                variant="subtitle2"
                                fontWeight={700}
                            >
                                {t(
                                    "pages.admin.personas.photos.viewer.position",
                                    {
                                        index: (index ?? 0) + 1,
                                        total,
                                    },
                                )}
                            </StyledTypography>
                            <StyledTooltip
                                title={t(
                                    "pages.admin.personas.photos.viewer.close",
                                )}
                            >
                                <StyledIconButton
                                    size="small"
                                    onClick={() => onIndexChange(null)}
                                >
                                    <CloseIcon />
                                </StyledIconButton>
                            </StyledTooltip>
                        </Box>

                        {slide ? (
                            <PendingDetails
                                slide={slide}
                                images={images}
                                onOpenImage={openById}
                            />
                        ) : image ? (
                            <>
                                {/* Подпись и «Описать фото» — у фото набора (в общей папке персоны нет) */}
                                {!shared && (
                                    <>
                                        {/* key: при смене фото или сохранении поле начинает с актуальной подписи */}
                                        <CaptionEditor
                                            key={`${image.id}:${image.caption}`}
                                            initial={image.caption}
                                            saving={caption.isPending}
                                            onSave={(text) =>
                                                caption.mutate({
                                                    imageId: image.id,
                                                    caption: text,
                                                })
                                            }
                                        />

                                        {image.captionMeta && (
                                            <AutoCaptionNote
                                                meta={image.captionMeta}
                                            />
                                        )}

                                        <DescribePanel
                                            personaId={personaId}
                                            datasetId={datasetId}
                                            image={image}
                                            onGenerateFrom={onGenerateFrom}
                                        />
                                    </>
                                )}

                                {image.generation && (
                                    <GenerationDetails
                                        generation={image.generation}
                                        source={image.source}
                                        images={images}
                                        onOpenImage={openById}
                                    />
                                )}

                                <StyledDivider />

                                <Box
                                    display="flex"
                                    flexDirection="column"
                                    gap={0.5}
                                >
                                    <StyledTypography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {t(
                                            "pages.admin.personas.photos.viewer.original",
                                            {
                                                width: image.original.width,
                                                height: image.original.height,
                                            },
                                        )}
                                    </StyledTypography>
                                    {image.train && (
                                        <StyledTypography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {t(
                                                "pages.admin.personas.photos.viewer.train",
                                                {
                                                    width: image.train.width,
                                                    height: image.train.height,
                                                },
                                            )}
                                        </StyledTypography>
                                    )}
                                </Box>

                                <Box
                                    mt="auto"
                                    display="flex"
                                    flexDirection="column"
                                    gap={1}
                                >
                                    {renderMove?.(image)}
                                    <StyledButton
                                        fullWidth
                                        color="error"
                                        variant="outlined"
                                        startIcon={<DeleteOutlineIcon />}
                                        onClick={handleDelete}
                                        loading={
                                            shared?.deleting ?? remove.isPending
                                        }
                                    >
                                        {t(
                                            "pages.admin.personas.photos.viewer.delete",
                                        )}
                                    </StyledButton>
                                </Box>
                            </>
                        ) : null}
                    </Box>
                </Box>
            </Dialog>
        </>
    );
}

/** Панель заготовки: настройки запуска (без seed и полного промпта) и «Отменить это фото» */
function PendingDetails({
    slide,
    images,
    onOpenImage,
}: {
    slide: PendingSlide;
    images: DatasetImageDto[];
    onOpenImage: (id: string) => void;
}) {
    const t = useTranslations();
    const skip = useSkipTaskItem();
    const { item } = slide;
    return (
        <>
            {slide.launch && (
                <GenerationDetails
                    launch={slide.launch}
                    source={slide.source}
                    images={images}
                    onOpenImage={onOpenImage}
                />
            )}
            {slide.canCancel && (
                <Box mt="auto">
                    <StyledButton
                        fullWidth
                        color="error"
                        variant="outlined"
                        startIcon={<CloseIcon />}
                        loading={
                            skip.isPending &&
                            skip.variables?.id === item.taskId &&
                            skip.variables.index === item.index
                        }
                        onClick={() =>
                            skip.mutate({ id: item.taskId, index: item.index })
                        }
                    >
                        {t("pages.admin.personas.photos.viewer.cancelPending")}
                    </StyledButton>
                </Box>
            )}
        </>
    );
}

/** Пометка «Автоподпись · модель»: подпись сделана «Описать фото»; ручная правка её снимает */
function AutoCaptionNote({ meta }: { meta: DatasetImageCaptionMetaDto }) {
    const t = useTranslations();
    const { data } = useAvailableAiModels(["CAPTION"]);
    const found = data?.models.find((m) => m.id === meta.modelId);
    const model = found?.name ?? meta.modelId;

    return (
        <StyledTooltip
            title={
                <Box display="flex" flexDirection="column" gap={0.5}>
                    <span>
                        {t("pages.admin.personas.photos.describe.autoHint", {
                            mode: t(
                                `pages.admin.personas.photos.describe.modes.${meta.mode}`,
                            ),
                        })}
                    </span>
                    <AiModelConfigLine config={meta.config} model={found} />
                </Box>
            }
        >
            <Box
                display="flex"
                alignItems="center"
                gap={0.5}
                color="secondary.main"
                mt={-0.5}
            >
                <SubjectIcon sx={{ fontSize: 14 }} />
                <StyledTypography variant="caption" fontWeight={600}>
                    {t("pages.admin.personas.photos.describe.auto", { model })}
                </StyledTypography>
                <ClientDate
                    date={meta.at}
                    variant="caption"
                    color="text.disabled"
                    format={(d, l) => `· ${smartDate({ date: d, locale: l })}`}
                />
            </Box>
        </StyledTooltip>
    );
}

function CaptionEditor({
    initial,
    saving,
    onSave,
}: {
    initial: string;
    saving: boolean;
    onSave: (caption: string) => void;
}) {
    const t = useTranslations();
    const [draft, setDraft] = useState(initial);
    const dirty = draft.trim() !== initial.trim();

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            <TextField
                label={t("pages.admin.personas.photos.caption.label")}
                placeholder={t(
                    "pages.admin.personas.photos.caption.placeholder",
                )}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                multiline
                minRows={4}
                maxRows={10}
                fullWidth
                slotProps={{
                    htmlInput: { maxLength: DATASET_CAPTION_MAX_LENGTH },
                }}
                helperText={`${draft.length} / ${DATASET_CAPTION_MAX_LENGTH}`}
            />
            <StyledButton
                variant="contained"
                startIcon={<SaveOutlinedIcon />}
                disabled={!dirty}
                loading={saving}
                onClick={() => onSave(draft)}
            >
                {t("pages.admin.personas.photos.caption.save")}
            </StyledButton>
        </Box>
    );
}
