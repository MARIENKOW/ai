"use client";

import { useState } from "react";
import {
    Box,
    LinearProgress,
    ToggleButton,
    ToggleButtonGroup,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import SubjectIcon from "@mui/icons-material/Subject";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import { useTranslations } from "next-intl";
import { DatasetImageDto, TaskDto } from "@myorg/shared/dto";
import { DESCRIBE_MODES, DescribeMode } from "@myorg/shared/form";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";
import { taskError, taskStage } from "@/components/task/taskText";
import { engineWaitText, parseEngineWait } from "@/components/task/engineWait";
import {
    isActiveTask,
    useCancelTask,
    usePersonaDescriptions,
    useProbeTask,
} from "@/hooks/tanstack/useTasks";
import {
    useDescribeImages,
    useUpdateCaption,
} from "@/hooks/tanstack/useDatasetMutations";
import { useConfirm } from "@/hooks/useConfirm";
import { useNow } from "@/hooks/useNow";
import { copyText } from "@/utils/clipboard/copyText";
import { snackbarError } from "@/utils/snackbar/snackbar.error";
import { snackbarInfo } from "@/utils/snackbar/snackbar.info";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

/** Последнее описание фото держим сутки — как генерации в шторке */
const RECENT_MS = 24 * 60 * 60 * 1000;

interface Props {
    personaId: string;
    datasetId: string;
    image: DatasetImageDto;
    /** «Сгенерировать по описанию»: открыть окно генерации с этим промптом */
    onGenerateFrom?: (prompt: string) => void;
}

/** Параметры и текст задачи описания (битые — пусто) */
const describeOf = (task: TaskDto, imageId: string) => {
    const params = task.params as { imageIds?: unknown; mode?: unknown };
    const items = (task.result as { items?: unknown } | null)?.items;
    const item = items
        ? Object.values(items as Record<string, unknown>).find(
              (i) => (i as { imageId?: unknown }).imageId === imageId,
          )
        : undefined;
    const text = (item as { text?: unknown } | undefined)?.text;
    return {
        mode: (params.mode === "prompt" ? "prompt" : "caption") as DescribeMode,
        text: typeof text === "string" ? text : null,
    };
};

/** Задача «Описать» именно этого фото (одно фото в задаче) */
const isForImage = (task: TaskDto, imageId: string, now: number) => {
    const ids = (task.params as { imageIds?: unknown }).imageIds;
    return (
        task.type === "DESCRIBE_DATASET_IMAGES" &&
        Array.isArray(ids) &&
        ids.length === 1 &&
        ids[0] === imageId &&
        (now <= 0 || now - new Date(task.createdAt).getTime() < RECENT_MS)
    );
};

/**
 * «Описать фото» в просмотре (Florence-2 PromptGen): подпись для обучения или промпт по фото.
 * Текст — из последней задачи описания этого фото: «Скопировать», «Сгенерировать по описанию»,
 * «Сохранить как подпись». Пока идёт — этап, «Отменить», при потере ComfyUI — отсчёт и «Проверить».
 */
export function DescribePanel({
    personaId,
    datasetId,
    image,
    onGenerateFrom,
}: Props) {
    const t = useTranslations();
    const now = useNow();
    const { data } = usePersonaDescriptions(personaId);
    const describe = useDescribeImages(personaId, datasetId);
    const caption = useUpdateCaption(personaId, datasetId);
    const cancel = useCancelTask();
    const probe = useProbeTask();
    const { confirm, confirmDialog } = useConfirm();

    // Список задач — новые сверху
    const task = (data?.data ?? []).find((x) => isForImage(x, image.id, now));
    const last = task ? describeOf(task, image.id) : null;
    const [chosen, setChosen] = useState<DescribeMode | null>(null);
    const mode = chosen ?? last?.mode ?? "caption";

    const active = !!task && isActiveTask(task);
    const failed =
        !!task && (task.status === "FAILED" || task.status === "INTERRUPTED");
    const text = task?.status === "SUCCEEDED" ? last?.text : null;
    const wait = task ? parseEngineWait(task) : null;
    const error = failed && task ? taskError(t, task) : null;

    const run = () =>
        describe.mutate({ imageIds: [image.id], mode, save: false });

    const handleCopy = async () => {
        if (!text) return;
        if (await copyText(text)) {
            snackbarSuccess(t("pages.admin.personas.photos.describe.copied"));
        } else {
            snackbarError(t("pages.admin.personas.photos.describe.copyFailed"));
        }
    };

    const handleSave = async () => {
        if (!text || !task) return;
        if (image.caption.trim()) {
            const ok = await confirm({
                title: t("pages.admin.personas.photos.describe.overwriteTitle"),
                description: t(
                    "pages.admin.personas.photos.describe.overwriteHint",
                ),
            });
            if (!ok) return;
        }
        caption.mutate({
            imageId: image.id,
            caption: text,
            describeTaskId: task.id,
        });
    };

    const handleProbe = () =>
        task &&
        probe.mutate(task.id, {
            onSuccess: ({ online }) => {
                if (online === false)
                    snackbarInfo(
                        t(
                            "pages.admin.personas.photos.generate.queue.probeFailed",
                        ),
                    );
                else if (online)
                    snackbarSuccess(
                        t("pages.admin.personas.photos.generate.queue.probeOk"),
                    );
            },
        });

    const modeName = (m: DescribeMode) =>
        t(`pages.admin.personas.photos.describe.modes.${m}`);
    const sameAsCaption = !!text && text === image.caption.trim();

    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                flexDirection: "column",
                gap: 1,
                p: 1.25,
                borderRadius: 2,
                border: "1px solid",
                borderColor: alpha(
                    theme.palette[wait ? "warning" : "secondary"].main,
                    0.3,
                ),
                bgcolor: alpha(
                    theme.palette[wait ? "warning" : "secondary"].main,
                    0.05,
                ),
            })}
        >
            {confirmDialog}
            <Box
                display="flex"
                alignItems="center"
                gap={0.75}
                color="secondary.main"
            >
                <SubjectIcon sx={{ fontSize: 18 }} />
                <StyledTypography variant="subtitle2" fontWeight={700}>
                    {t("pages.admin.personas.photos.describe.title")}
                </StyledTypography>
            </Box>

            {/* Режим и запуск */}
            <Box display="flex" gap={1} alignItems="center" flexWrap="wrap">
                <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={mode}
                    disabled={active}
                    onChange={(_, value: DescribeMode | null) =>
                        value && setChosen(value)
                    }
                >
                    {DESCRIBE_MODES.map((m) => (
                        <ToggleButton
                            key={m}
                            value={m}
                            sx={{ px: 1.5, textTransform: "none" }}
                        >
                            {modeName(m)}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <StyledButton
                    size="small"
                    variant={text ? "outlined" : "contained"}
                    color="secondary"
                    startIcon={<SubjectIcon />}
                    onClick={run}
                    loading={describe.isPending}
                    disabled={active}
                    sx={{ ml: "auto" }}
                >
                    {t(
                        text
                            ? "pages.admin.personas.photos.describe.again"
                            : "pages.admin.personas.photos.describe.run",
                    )}
                </StyledButton>
            </Box>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                lineHeight={1.4}
            >
                {t(`pages.admin.personas.photos.describe.modeHint.${mode}`)}
            </StyledTypography>

            {/* Идёт */}
            {active && task && (
                <Box display="flex" flexDirection="column" gap={0.75}>
                    <StyledTypography
                        variant="caption"
                        fontWeight={700}
                        color={wait ? "warning.main" : "info.main"}
                    >
                        {wait
                            ? `${t("pages.admin.personas.photos.generate.queue.waiting")} · ${engineWaitText(t, wait, now)}`
                            : (taskStage(t, task) ??
                              t(
                                  "pages.admin.personas.photos.describe.running",
                              ))}
                    </StyledTypography>
                    <LinearProgress
                        color={wait ? "warning" : "info"}
                        sx={{ height: 3, borderRadius: 99 }}
                    />
                    <StyledTypography
                        variant="caption"
                        color="text.disabled"
                        lineHeight={1.4}
                    >
                        {t(
                            wait
                                ? "pages.admin.personas.photos.generate.queue.waitingHint"
                                : "pages.admin.personas.photos.describe.firstRunHint",
                        )}
                    </StyledTypography>
                    <Box display="flex" gap={1} flexWrap="wrap">
                        <StyledButton
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<StopCircleOutlinedIcon />}
                            onClick={() => cancel.mutate(task.id)}
                            loading={cancel.isPending}
                            disabled={task.cancelRequested}
                        >
                            {t("pages.admin.personas.photos.describe.cancel")}
                        </StyledButton>
                        {wait && (
                            <StyledButton
                                size="small"
                                variant="outlined"
                                color="warning"
                                startIcon={<RefreshIcon />}
                                onClick={handleProbe}
                                loading={probe.isPending}
                            >
                                {t(
                                    "pages.admin.personas.photos.generate.queue.probe",
                                )}
                            </StyledButton>
                        )}
                    </Box>
                </Box>
            )}

            {/* Ошибка — с подробностями (жучок); «Описать» выше — повтор */}
            {error && task && (
                <Box
                    sx={(theme) => ({
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 0.5,
                        px: 1,
                        py: 0.75,
                        borderRadius: 1.5,
                        bgcolor: alpha(theme.palette.error.main, 0.08),
                    })}
                >
                    <StyledTypography
                        variant="caption"
                        color="error.main"
                        flex={1}
                        minWidth={0}
                        lineHeight={1.4}
                    >
                        {error}
                    </StyledTypography>
                    <ErrorDataButton errorData={task.errorData} />
                </Box>
            )}

            {/* Готово */}
            {text && last && (
                <Box display="flex" flexDirection="column" gap={1}>
                    <StyledTypography variant="caption" color="text.secondary">
                        {t("pages.admin.personas.photos.describe.result", {
                            mode: modeName(last.mode),
                        })}
                    </StyledTypography>
                    <StyledTypography
                        variant="body2"
                        sx={(theme) => ({
                            p: 1,
                            borderRadius: 1.5,
                            bgcolor: alpha(theme.palette.text.primary, 0.04),
                            wordBreak: "break-word",
                            maxHeight: 220,
                            overflowY: "auto",
                            userSelect: "text",
                        })}
                    >
                        {text}
                    </StyledTypography>
                    <Box display="flex" gap={1} flexWrap="wrap">
                        <StyledButton
                            size="small"
                            variant="outlined"
                            startIcon={<ContentCopyIcon />}
                            onClick={handleCopy}
                        >
                            {t("pages.admin.personas.photos.describe.copy")}
                        </StyledButton>
                        {onGenerateFrom && (
                            <StyledButton
                                size="small"
                                variant="contained"
                                startIcon={<AutoAwesomeIcon />}
                                onClick={() => onGenerateFrom(text)}
                            >
                                {t(
                                    "pages.admin.personas.photos.describe.generate",
                                )}
                            </StyledButton>
                        )}
                        <StyledTooltip
                            title={
                                sameAsCaption
                                    ? t(
                                          "pages.admin.personas.photos.describe.sameAsCaption",
                                      )
                                    : ""
                            }
                        >
                            <span>
                                <StyledButton
                                    size="small"
                                    variant="outlined"
                                    startIcon={<SaveOutlinedIcon />}
                                    onClick={handleSave}
                                    loading={caption.isPending}
                                    disabled={sameAsCaption}
                                >
                                    {t(
                                        "pages.admin.personas.photos.describe.saveCaption",
                                    )}
                                </StyledButton>
                            </span>
                        </StyledTooltip>
                    </Box>
                </Box>
            )}
        </Box>
    );
}
