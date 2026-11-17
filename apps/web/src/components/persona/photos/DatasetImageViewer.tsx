"use client";

import { useEffect, useState } from "react";
import { Box, Dialog, TextField, useMediaQuery, useTheme } from "@mui/material";
import { alpha } from "@mui/material/styles";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import SubjectIcon from "@mui/icons-material/Subject";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { useTranslations } from "next-intl";
import { DatasetImageCaptionMetaDto, DatasetImageDto } from "@myorg/shared/dto";
import { smartDate } from "@myorg/shared/utils";
import { DATASET_CAPTION_MAX_LENGTH } from "@myorg/shared/form";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { ClientDate } from "@/components/common/ClientDate";
import { DescribePanel } from "@/components/persona/photos/DescribePanel";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import { useConfirm } from "@/hooks/useConfirm";
import {
    useDeleteDatasetImages,
    useUpdateCaption,
} from "@/hooks/tanstack/useDatasetMutations";

interface Props {
    personaId: string;
    datasetId: string;
    images: DatasetImageDto[];
    /** Кнопка «Переместить в…» для текущего фото */
    renderMove?: (image: DatasetImageDto) => React.ReactNode;
    /** «Сгенерировать по описанию» из «Описать фото» */
    onGenerateFrom?: (prompt: string) => void;
    index: number | null;
    onIndexChange: (index: number | null) => void;
}

const navButtonSx = {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    bgcolor: "rgba(0,0,0,0.45)",
    color: "#fff",
    "&:hover": { bgcolor: "rgba(0,0,0,0.65)" },
} as const;

/** Просмотр фото крупно: стрелки ← →, подпись, размеры, удаление */
export function DatasetImageViewer({
    personaId,
    datasetId,
    images,
    renderMove,
    onGenerateFrom,
    index,
    onIndexChange,
}: Props) {
    const t = useTranslations();
    const theme = useTheme();
    const mobile = useMediaQuery(theme.breakpoints.down("md"));
    const { confirm, confirmDialog } = useConfirm();
    const caption = useUpdateCaption(personaId, datasetId);
    const remove = useDeleteDatasetImages(personaId, datasetId);

    const image = index !== null ? images[index] : undefined;

    // Фото удалили — закрываем или сдвигаемся на соседнее
    useEffect(() => {
        if (index !== null && !image) {
            onIndexChange(
                images.length ? Math.min(index, images.length - 1) : null,
            );
        }
    }, [index, image, images.length, onIndexChange]);

    const go = (delta: number) => {
        if (index === null || images.length === 0) return;
        onIndexChange((index + delta + images.length) % images.length);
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

    if (!image) return confirmDialog;

    const handleDelete = async () => {
        const ok = await confirm({
            title: t("pages.admin.personas.photos.viewer.deleteTitle"),
        });
        if (ok) remove.mutate([image.id]);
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
                        {images.length > 1 && (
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
                        width={{ xs: "100%", md: 360 }}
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
                                        total: images.length,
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
                            <AutoCaptionNote meta={image.captionMeta} />
                        )}

                        <DescribePanel
                            personaId={personaId}
                            datasetId={datasetId}
                            image={image}
                            onGenerateFrom={onGenerateFrom}
                        />

                        {image.generation && (
                            <Box
                                sx={(theme) => ({
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 0.5,
                                    p: 1.25,
                                    borderRadius: 2,
                                    border: "1px solid",
                                    borderColor: alpha(
                                        theme.palette.primary.main,
                                        0.3,
                                    ),
                                    bgcolor: alpha(
                                        theme.palette.primary.main,
                                        0.06,
                                    ),
                                })}
                            >
                                <Box
                                    display="flex"
                                    alignItems="center"
                                    gap={0.75}
                                    color="primary.main"
                                >
                                    {image.source === "AUGMENTED" ? (
                                        <AutoFixHighIcon
                                            sx={{ fontSize: 16 }}
                                        />
                                    ) : (
                                        <AutoAwesomeIcon
                                            sx={{ fontSize: 16 }}
                                        />
                                    )}
                                    <StyledTypography
                                        variant="subtitle2"
                                        fontWeight={700}
                                    >
                                        {t(
                                            image.source === "AUGMENTED"
                                                ? "pages.admin.personas.photos.augment.augmented"
                                                : "pages.admin.personas.photos.generate.generated",
                                        )}
                                    </StyledTypography>
                                </Box>
                                {image.generation.referenceIds.length > 0 && (
                                    <ReferenceThumbs
                                        ids={image.generation.referenceIds}
                                        images={images}
                                        onOpen={(id) => {
                                            const i = images.findIndex(
                                                (x) => x.id === id,
                                            );
                                            if (i >= 0) onIndexChange(i);
                                        }}
                                    />
                                )}
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {t(
                                        "pages.admin.personas.photos.generate.promptLabel",
                                    )}
                                </StyledTypography>
                                <StyledTypography
                                    variant="body2"
                                    sx={{ wordBreak: "break-word" }}
                                    title={image.generation.fullPrompt}
                                >
                                    {image.generation.prompt}
                                </StyledTypography>
                                {image.generation.negativePrompt && (
                                    <>
                                        <StyledTypography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {t(
                                                "pages.admin.personas.photos.generate.negative",
                                            )}
                                        </StyledTypography>
                                        <StyledTypography
                                            variant="body2"
                                            sx={{ wordBreak: "break-word" }}
                                        >
                                            {image.generation.negativePrompt}
                                        </StyledTypography>
                                    </>
                                )}
                                <StyledTypography
                                    variant="caption"
                                    color="text.disabled"
                                >
                                    {t(
                                        "pages.admin.personas.photos.generate.details",
                                        {
                                            model: image.generation.modelId,
                                            width: image.generation.width,
                                            height: image.generation.height,
                                            seed: image.generation.seed,
                                        },
                                    )}
                                </StyledTypography>
                            </Box>
                        )}

                        <StyledDivider />

                        <Box display="flex" flexDirection="column" gap={0.5}>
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
                                loading={remove.isPending}
                            >
                                {t("pages.admin.personas.photos.viewer.delete")}
                            </StyledButton>
                        </Box>
                    </Box>
                </Box>
            </Dialog>
        </>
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

/** Пометка «Автоподпись · модель»: подпись сделана «Описать фото»; ручная правка её снимает */
function AutoCaptionNote({ meta }: { meta: DatasetImageCaptionMetaDto }) {
    const t = useTranslations();
    const { data } = useAvailableAiModels(["CAPTION"]);
    const model =
        data?.models.find((m) => m.id === meta.modelId)?.name ?? meta.modelId;

    return (
        <StyledTooltip
            title={t("pages.admin.personas.photos.describe.autoHint", {
                mode: t(
                    `pages.admin.personas.photos.describe.modes.${meta.mode}`,
                ),
            })}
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
