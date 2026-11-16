"use client";

import { useRef, useState } from "react";
import { Box, IconButton, Stack } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import ImageIcon from "@mui/icons-material/Image";
import { useTranslations } from "next-intl";
import { isCancel } from "axios";
import { DatasetImageDto } from "@myorg/shared/dto";
import {
    DATASET_IMAGE_CONFIG,
    DATASET_IMAGE_MIN_SIDE,
} from "@myorg/shared/form";
import { MessageKeyType } from "@myorg/shared/i18n";
import { formatBytes } from "@myorg/shared/utils";
import { DropZone } from "@/components/features/form/fields/uncontrolled/DropZone";
import { UploadTrigger } from "@/components/features/Uploader/UploadTrigger";
import { UploadQueue } from "@/components/features/Uploader/UploadQueue";
import { StyledDrawer } from "@/components/ui/StyledDrawer";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { useUploadQueue } from "@/hooks/useUploadQueue";
import { useDatasetCache } from "@/hooks/tanstack/useDatasetMutations";
import { normalizeError } from "@/helpers/error/error.type.helper";
import { snackbarError } from "@/utils/snackbar/snackbar.error";
import { DatasetUploadService } from "@/services/persona/dataset.service";
import { $apiAdminAxiosClient } from "@/utils/api/admin/axios.admin.client";

const { upload } = new DatasetUploadService($apiAdminAxiosClient);

const DRAWER_WIDTH = 340;

/** Короткая сторона картинки; null — браузер не умеет её декодировать (TIFF) — решит сервер */
async function shortSide(file: File): Promise<number | null> {
    try {
        const bitmap = await createImageBitmap(file);
        const side = Math.min(bitmap.width, bitmap.height);
        bitmap.close();
        return side;
    } catch {
        return null;
    }
}

/** Проверка до отправки — те же правила, что на сервере */
async function validate(file: File): Promise<MessageKeyType | null> {
    if (!DATASET_IMAGE_CONFIG.allowedMimeTypes.includes(file.type)) {
        return "form.file.unsupportedType";
    }
    if (file.size > DATASET_IMAGE_CONFIG.maxFileSizeBytes) {
        return "form.file.dataset.tooLarge";
    }
    const side = await shortSide(file);
    if (side !== null && side < DATASET_IMAGE_MIN_SIDE) {
        return "form.file.dataset.tooSmall";
    }
    return null;
}

export function DatasetUploader({
    personaId,
    datasetId,
    large,
}: {
    personaId: string;
    datasetId: string;
    /** Большая зона для пустого набора */
    large?: boolean;
}) {
    const t = useTranslations();
    const { setImages } = useDatasetCache(personaId);
    const [open, setOpen] = useState(false);

    // Одинаковые ошибки подряд (например, 10 маленьких фото) — одним сообщением;
    // какой именно файл не прошёл — видно в очереди
    const lastError = useRef("");
    const showOnce = (message: string) => {
        if (message === lastError.current) return;
        lastError.current = message;
        snackbarError(message);
        setTimeout(() => (lastError.current = ""), 3000);
    };

    const queue = useUploadQueue<DatasetImageDto[]>({
        upload: (file, { signal, onProgress }) =>
            upload(personaId, datasetId, file, {
                signal,
                onUploadProgress: (e) => onProgress(e.loaded, e.total ?? 0),
            }).then((r) => r.data),
        concurrency: 3,
        isCancel: (e) => isCancel(e),
        onSuccess: (created) =>
            setImages(datasetId, (images) => [...images, ...created]),
        onError: (error) => {
            const { fields, root } = normalizeError<{ images: unknown }>({
                error,
                t,
            });
            const key = fields?.images?.[0];
            showOnce(key ? t(key) : (root?.[0]?.message ?? ""));
        },
    });

    const handleFiles = async (files: File[]) => {
        const checks = await Promise.all(files.map(validate));
        const ok: File[] = [];
        const rejected: File[] = [];
        checks.forEach((error, i) => {
            if (error) {
                rejected.push(files[i]);
                showOnce(t(error));
            } else {
                ok.push(files[i]);
            }
        });
        queue.add(ok, rejected);
        if (ok.length > 4) setOpen(true);
    };

    const { stats } = queue;

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            <Box sx={large ? { "& > *": { minHeight: 220 } } : undefined}>
                <DropZone
                    onFiles={handleFiles}
                    accept={DATASET_IMAGE_CONFIG.allowedMimeTypes}
                    multiple
                    labelIdle={t("pages.admin.personas.photos.upload.idle")}
                    labelActive={t("pages.admin.personas.photos.upload.active")}
                    sublabel={t("pages.admin.personas.photos.upload.sublabel", {
                        min: DATASET_IMAGE_MIN_SIDE,
                        size: formatBytes(
                            DATASET_IMAGE_CONFIG.maxFileSizeBytes,
                        ),
                    })}
                />
            </Box>

            {stats.total > 0 && (
                <Box>
                    <UploadTrigger
                        onClick={() => setOpen(true)}
                        total={stats.total}
                        done={stats.done}
                        errors={stats.errors}
                        activeCount={stats.activeCount}
                        waiting={stats.waiting}
                        avgProgress={stats.avgProgress}
                        triggerLabel={t(
                            "pages.admin.personas.photos.upload.trigger",
                        )}
                    />
                </Box>
            )}

            <StyledDrawer
                anchor="right"
                open={open}
                onClose={() => setOpen(false)}
                sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
                slotProps={{
                    paper: {
                        sx: {
                            width: DRAWER_WIDTH,
                            display: "flex",
                            flexDirection: "column",
                        },
                    },
                }}
            >
                <Box
                    sx={{
                        px: 2.5,
                        py: 2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderBottom: 1,
                        borderColor: "divider",
                        flexShrink: 0,
                    }}
                >
                    <Stack direction="row" alignItems="center" gap={1}>
                        <UploadFileIcon
                            sx={{ fontSize: 18, color: "primary.main" }}
                        />
                        <StyledTypography variant="subtitle2" fontWeight={700}>
                            {t("pages.admin.personas.photos.upload.queue")}
                        </StyledTypography>
                    </Stack>
                    <IconButton
                        size="small"
                        onClick={() => setOpen(false)}
                        sx={{ color: "text.disabled" }}
                    >
                        <CloseIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                </Box>
                <Box sx={{ flex: 1, overflowY: "auto", p: 2 }}>
                    <UploadQueue
                        uploads={queue.uploads}
                        busy={stats.busy}
                        done={stats.done}
                        total={stats.total}
                        errors={stats.errors}
                        cancellableCount={stats.cancellableCount}
                        hasFinished={stats.hasFinished}
                        fileIcon={(color) => (
                            <ImageIcon sx={{ fontSize: 17, color }} />
                        )}
                        onRemove={queue.remove}
                        onCancel={queue.cancel}
                        onCancelAll={queue.cancelAll}
                        onClearFinished={queue.clearFinished}
                    />
                </Box>
            </StyledDrawer>
        </Box>
    );
}
