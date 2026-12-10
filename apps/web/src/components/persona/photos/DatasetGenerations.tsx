"use client";

import { useState } from "react";
import { Box, IconButton, LinearProgress, Stack } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CloseIcon from "@mui/icons-material/Close";
import ReplayIcon from "@mui/icons-material/Replay";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { AiModelDto } from "@myorg/shared/dto";
import {
    GENERATE_SIZES,
    GenerateDatasetImagesDtoOutput,
    GenerateDatasetImagesTaskParamsSchema,
} from "@myorg/shared/form";
import { AvailableLanguage, MessageKeyType } from "@myorg/shared/i18n";
import { formatDuration, smartDate } from "@myorg/shared/utils";
import { UploadTrigger } from "@/components/features/Uploader/UploadTrigger";
import { StyledDrawer } from "@/components/ui/StyledDrawer";
import { StyledPaper } from "@/components/ui/StyledPaper";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { ClientDate } from "@/components/common/ClientDate";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";
import { taskError } from "@/components/task/taskText";
import { EngineWait, engineWaitText } from "@/components/task/engineWait";
import { GenerationItemRow } from "@/components/persona/photos/GenerationItemRow";
import { dismissGenerations } from "@/components/persona/photos/generationDismissed";
import {
    DatasetBatchKind,
    DatasetGeneration,
    estimateLeftSec,
    lostProcess,
} from "@/components/persona/photos/useDatasetGenerations";
import { useAvailableAiModels } from "@/hooks/tanstack/useAiModels";
import {
    useCancelTask,
    useCheckTask,
    useProbeTask,
    useResumeTask,
    useSkipTaskItem,
    useTaskWorkers,
} from "@/hooks/tanstack/useTasks";
import { useConfirm } from "@/hooks/useConfirm";
import { useNow } from "@/hooks/useNow";
import { useRepeatGeneration } from "@/hooks/tanstack/useDatasetMutations";
import { snackbarInfo } from "@/utils/snackbar/snackbar.info";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import { TaskDto } from "@myorg/shared/dto";

const DRAWER_WIDTH = 380;
/** Шторку открывает ссылка из уведомления: …?generation=open / …?captioning=open */
const OPEN_PARAMS: Record<DatasetBatchKind, string> = {
    generate: "generation",
    caption: "captioning",
};

/** Тексты, которые у «Подписать фото» свои (остальное — общее с генерацией) */
const CAPTION_KEYS = new Set([
    "trigger.busy",
    "trigger.partial",
    "trigger.done",
    "trigger.open",
    "queue.title",
    "bar.progress",
    "queue.status.SUCCEEDED",
    "queue.status.FAILED",
    "queue.status.CANCELLED",
    "queue.status.INTERRUPTED",
]);

/** Ключ перевода плашки и шторки для своего типа пакета */
const batchKey = (kind: DatasetBatchKind, key: string): MessageKeyType =>
    (kind === "caption" && CAPTION_KEYS.has(key)
        ? `pages.admin.personas.photos.captionRun.${key}`
        : `pages.admin.personas.photos.generate.${key}`) as MessageKeyType;

/** t для ключей, собранных из частей (тип ключа известен только во время работы) */
type LooseT = (
    key: MessageKeyType,
    values?: Record<string, string | number>,
) => string;

/**
 * Генерация на странице набора — по образцу загрузки: плашка со сводкой (цвет по состоянию)
 * и шторка справа со строкой на каждое фото, ошибками и «Повторить» / «Очистить».
 */
export function DatasetGenerations({
    kind = "generate",
    generations,
    onOpenImage,
}: {
    /** generate — генерация и «Дополнить», caption — «Подписать фото» */
    kind?: DatasetBatchKind;
    generations: DatasetGeneration[];
    /** Открыть готовое фото в просмотре набора */
    onOpenImage: (imageId: string) => void;
}) {
    const t = useTranslations();
    const tb = t as unknown as LooseT;
    const locale = useLocale() as AvailableLanguage;
    const now = useNow();
    const [opened, setOpened] = useState(false);
    const { data: models } = useAvailableAiModels([
        kind === "caption" ? "CAPTION" : "TEXT_TO_IMAGE",
    ]);
    const OPEN_PARAM = OPEN_PARAMS[kind];
    // «Подробнее» в уведомлении открывает шторку сразу: …/photos?set=<id>&generation=open
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const fromUrl = searchParams.get(OPEN_PARAM) === "open";
    const open = opened || fromUrl;
    const setOpen = (next: boolean) => {
        setOpened(next);
        if (!next && fromUrl) {
            const params = new URLSearchParams(searchParams.toString());
            params.delete(OPEN_PARAM);
            const qs = params.toString();
            router.replace(`${pathname}${qs ? `?${qs}` : ""}`, {
                scroll: false,
            });
        }
    };

    // Нет ни одного живого исполнителя — задачи ждут его запуска (говорим прямо)
    const workers = useTaskWorkers(generations.some((g) => g.active)).data;

    if (generations.length === 0) return null;

    const active = generations.filter((g) => g.active);
    const finished = generations.filter((g) => !g.active);
    const sum = (pick: (g: DatasetGeneration) => number, list = generations) =>
        list.reduce((acc, g) => acc + pick(g), 0);

    const total = sum((g) => g.total);
    const done = sum((g) => g.done);
    const failed = sum((g) => g.failed);
    const busy = active.length > 0;
    const interrupted = finished.some(
        (g) => g.task.status === "FAILED" || g.task.status === "INTERRUPTED",
    );
    const progressed = sum((g) => g.done + g.currentFraction, active);
    const activeTotal = sum((g) => g.total, active);
    const left = active
        .map((g) => estimateLeftSec(g, now))
        .filter((s): s is number => s !== null);
    const leftSec = left.length ? Math.max(...left) : null;

    // ComfyUI не отвечает — жёлтым сразу: «попытка N из M через K с»
    const engineWait = active
        .map((g) => g.engineWait)
        .find((w): w is EngineWait => w !== null);

    // Процесс генерации пропал (перезапуск сервера) — жёлтым, с отсчётом до продолжения
    const lost = active.map((g) => lostProcess(g, now)).find((l) => l !== null);
    const noWorker = busy && workers?.online === false;

    const tone =
        engineWait || lost || noWorker
            ? "warning"
            : busy
              ? "info"
              : failed > 0 || interrupted
                ? "error"
                : "success";
    const title = noWorker
        ? t("pages.admin.personas.photos.generate.noWorker.title")
        : lost
          ? t("pages.admin.personas.photos.generate.trigger.lost")
          : engineWait
            ? t("pages.admin.personas.photos.generate.trigger.waiting")
            : busy
              ? tb(batchKey(kind, "trigger.busy"), {
                    done: sum((g) => g.done, active),
                    total: activeTotal,
                })
              : failed > 0 || interrupted
                ? tb(batchKey(kind, "trigger.partial"), {
                      done,
                      total,
                  })
                : tb(batchKey(kind, "trigger.done"), {
                      done,
                  });
    const subtitle = noWorker
        ? t("pages.admin.personas.photos.generate.noWorker.short")
        : lost
          ? lost.autoInSec > 0
              ? t("pages.admin.personas.photos.generate.lost.autoIn", {
                    seconds: lost.autoInSec,
                })
              : t("pages.admin.personas.photos.generate.lost.soon")
          : engineWait
            ? engineWaitText(t, engineWait, now)
            : active.some((g) => g.resuming)
              ? t("pages.admin.personas.photos.generate.queue.resuming")
              : busy
                ? leftSec && leftSec > 0
                    ? t("pages.admin.personas.photos.generate.bar.eta", {
                          time: duration(leftSec, locale),
                      })
                    : t(
                          active.every((g) => g.task.status === "QUEUED")
                              ? "pages.admin.personas.photos.generate.bar.queued"
                              : "pages.admin.personas.photos.generate.bar.preparing",
                      )
                : failed > 0 || interrupted
                  ? t("pages.admin.personas.photos.generate.trigger.failedHint")
                  : t("uploader.summaryOpenHint");

    return (
        <Box>
            <UploadTrigger
                onClick={() => setOpen(true)}
                // не 0 — мини-прогресс делит на total
                total={Math.max(1, busy ? activeTotal : total)}
                done={busy ? Math.round(progressed) : done}
                errors={failed}
                activeCount={busy ? 1 : 0}
                waiting={0}
                avgProgress={0}
                triggerLabel=""
                tooltip={tb(batchKey(kind, "trigger.open"))}
                summary={{ title, subtitle, tone, busy }}
            />

            <StyledDrawer
                anchor="right"
                open={open}
                onClose={() => setOpen(false)}
                // Как у окон: подтверждение «Отменить всё» (открывается позже) встаёт поверх шторки
                sx={{ zIndex: (theme) => theme.zIndex.modal }}
                slotProps={{
                    paper: {
                        sx: {
                            width: { xs: "100%", sm: DRAWER_WIDTH },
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
                        <AutoAwesomeIcon
                            sx={{ fontSize: 18, color: "primary.main" }}
                        />
                        <StyledTypography variant="subtitle2" fontWeight={700}>
                            {tb(batchKey(kind, "queue.title"))}
                        </StyledTypography>
                    </Stack>
                    <Stack direction="row" alignItems="center" gap={1}>
                        {finished.length > 0 && (
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                                onClick={() =>
                                    dismissGenerations(
                                        finished.map((g) => g.task.id),
                                    )
                                }
                                sx={{
                                    cursor: "pointer",
                                    userSelect: "none",
                                    "&:hover": { color: "text.primary" },
                                    transition: "color 0.2s",
                                }}
                            >
                                {t("uploader.clear")}
                            </StyledTypography>
                        )}
                        <IconButton
                            size="small"
                            onClick={() => setOpen(false)}
                            sx={{ color: "text.disabled" }}
                        >
                            <CloseIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                    </Stack>
                </Box>
                <Box
                    sx={{
                        flex: 1,
                        overflowY: "auto",
                        p: 2,
                        display: "flex",
                        flexDirection: "column",
                        gap: 2.5,
                    }}
                >
                    {generations.map((g) => (
                        <GenerationCard
                            key={g.task.id}
                            generation={g}
                            model={modelOf(models?.models, g.modelId)}
                            leftSec={estimateLeftSec(g, now)}
                            onOpenImage={(id) => {
                                setOpen(false);
                                onOpenImage(id);
                            }}
                        />
                    ))}
                </Box>
            </StyledDrawer>
        </Box>
    );
}

/** Одна генерация в шторке: что генерируем, состояние, ошибка, действия, фото */
function GenerationCard({
    generation: g,
    model,
    leftSec,
    onOpenImage,
}: {
    generation: DatasetGeneration;
    model?: AiModelDto;
    leftSec: number | null;
    onOpenImage: (imageId: string) => void;
}) {
    const t = useTranslations();
    const tb = t as unknown as LooseT;
    const locale = useLocale() as AvailableLanguage;
    const cancel = useCancelTask();
    const resume = useResumeTask();
    const skip = useSkipTaskItem();
    const check = useCheckTask();
    const probe = useProbeTask();
    const repeat = useRepeatGeneration();
    const { confirm, confirmDialog } = useConfirm();
    const { task } = g;
    const error = taskError(t, task);
    const failed = task.status === "FAILED" || task.status === "INTERRUPTED";
    const cancelled = task.status === "CANCELLED";
    const now = useNow();
    const preparing =
        task.status === "QUEUED" ||
        task.stage === "tasks.stage.checking" ||
        g.resuming;
    const value =
        g.total > 0 ? ((g.done + g.currentFraction) / g.total) * 100 : 0;
    const lost = lostProcess(g, now);
    // Ни одного живого исполнителя: задача не «зависла», а ждёт его запуска — так и пишем
    const workers = useTaskWorkers(g.active).data;
    const noWorker = g.active && workers?.online === false;
    // Сколько задач в очереди перед этой (своих и чужих)
    const queueAhead =
        task.status === "QUEUED" && workers
            ? Math.max(0, workers.queue.indexOf(task.id))
            : 0;
    const tone =
        g.engineWait || lost || noWorker
            ? "warning"
            : g.active
              ? "info"
              : failed
                ? task.status === "INTERRUPTED"
                    ? "warning"
                    : "error"
                : cancelled
                  ? "warning"
                  : "success";

    // «Продолжить» ту же задачу: готовые остаются, делаются только несделанные
    const canResume = !g.active && task.canResume && g.retryCount > 0;
    const repeatBody = repeatParams(task);
    const canRepeat = !g.active && !!task.persona && !!repeatBody;

    const handleRepeat = () => {
        if (!task.persona || !repeatBody) return;
        repeat.mutate({ personaId: task.persona.id, body: repeatBody });
    };

    const handleProbe = () =>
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

    const handleCancel = async () => {
        const ok = await confirm({
            title: t("pages.admin.personas.photos.generate.bar.cancelTitle"),
            description: t(
                "pages.admin.personas.photos.generate.bar.cancelHint",
            ),
        });
        if (ok) cancel.mutate(task.id);
    };

    // Итог — только у завершённой (для «в очереди» / «идёт» такого текста нет)
    const finishedStatus = g.active
        ? ""
        : tb(
              batchKey(
                  g.kind,
                  `queue.status.${task.status as "SUCCEEDED" | "FAILED" | "CANCELLED" | "INTERRUPTED"}`,
              ),
              { done: g.done, total: g.total },
          );
    const status = noWorker
        ? t("pages.admin.personas.photos.generate.noWorker.title")
        : g.engineWait
          ? `${t("pages.admin.personas.photos.generate.queue.waiting")} · ${engineWaitText(t, g.engineWait, now)}`
          : g.resuming
            ? t("pages.admin.personas.photos.generate.queue.resuming")
            : g.active
              ? preparing
                  ? task.status === "QUEUED" && queueAhead > 0
                      ? t(
                            "pages.admin.personas.photos.generate.bar.queuedAhead",
                            {
                                count: queueAhead,
                            },
                        )
                      : t(
                            task.status === "QUEUED"
                                ? "pages.admin.personas.photos.generate.bar.queued"
                                : "pages.admin.personas.photos.generate.bar.preparing",
                        )
                  : [
                        tb(batchKey(g.kind, "bar.progress"), {
                            done: g.done,
                            total: g.total,
                        }),
                        leftSec && leftSec > 0
                            ? t(
                                  "pages.admin.personas.photos.generate.bar.eta",
                                  {
                                      time: duration(leftSec, locale),
                                  },
                              )
                            : null,
                    ]
                        .filter(Boolean)
                        .join(" · ")
              : g.cancelledItems > 0
                ? t(
                      "pages.admin.personas.photos.generate.queue.withCancelled",
                      {
                          status: finishedStatus,
                          count: g.cancelledItems,
                      },
                  )
                : finishedStatus;

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            {confirmDialog}
            <StyledPaper
                variant="outlined"
                sx={(theme) => ({
                    p: 1.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1,
                    borderColor: alpha(theme.palette[tone].main, 0.35),
                    bgcolor: alpha(theme.palette[tone].main, 0.05),
                })}
            >
                <StyledTypography
                    variant="body2"
                    fontWeight={600}
                    sx={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        wordBreak: "break-word",
                    }}
                    title={g.prompt}
                >
                    {g.kind === "caption"
                        ? t(
                              "pages.admin.personas.photos.captionRun.cardTitle",
                              {
                                  mode: t(
                                      `pages.admin.personas.photos.describe.modes.${g.describeMode ?? "caption"}`,
                                  ),
                              },
                          )
                        : g.prompt}
                </StyledTypography>
                <StyledTypography variant="caption" color="text.secondary">
                    {[
                        g.references > 0 &&
                            t("pages.admin.personas.photos.augment.byPhotos", {
                                count: g.references,
                            }),
                        g.size &&
                            `${t(`pages.admin.personas.photos.generate.sizes.${g.size}`)} ${GENERATE_SIZES[g.size].width}×${GENERATE_SIZES[g.size].height}`,
                        model?.name ?? g.modelId,
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </StyledTypography>
                {g.loras.length > 0 && (
                    <Box display="flex" gap={0.5} flexWrap="wrap">
                        {g.loras.map((l) => (
                            <StyledChip
                                key={l.name}
                                size="small"
                                variant="outlined"
                                label={`${l.name} · ${l.strength.toFixed(2)}`}
                            />
                        ))}
                    </Box>
                )}
                <ClientDate
                    date={task.createdAt}
                    variant="caption"
                    color="text.disabled"
                    format={(d, l) =>
                        t("pages.admin.tasks.card.created", {
                            time: smartDate({ date: d, locale: l }),
                        })
                    }
                />

                <StyledTypography
                    variant="caption"
                    fontWeight={700}
                    color={`${tone}.main`}
                >
                    {task.cancelRequested && g.active
                        ? t("pages.admin.tasks.card.cancelling")
                        : status}
                </StyledTypography>
                {g.active && (
                    <LinearProgress
                        variant={preparing ? "indeterminate" : "determinate"}
                        value={value}
                        color={task.cancelRequested ? "warning" : "info"}
                        sx={{
                            height: 3,
                            borderRadius: 99,
                            "& .MuiLinearProgress-bar": { borderRadius: 99 },
                        }}
                    />
                )}

                {/* Нет живого исполнителя — задачи ждут его; когда появится, продолжат сами */}
                {noWorker && (
                    <Box
                        sx={(theme) => ({
                            display: "flex",
                            flexDirection: "column",
                            gap: 0.5,
                            px: 1,
                            py: 0.75,
                            borderRadius: 1.5,
                            bgcolor: alpha(theme.palette.warning.main, 0.08),
                        })}
                    >
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                            lineHeight={1.4}
                        >
                            {t(
                                "pages.admin.personas.photos.generate.noWorker.hint",
                            )}
                        </StyledTypography>
                        {workers?.lastSeenAt && (
                            <ClientDate
                                date={workers.lastSeenAt}
                                variant="caption"
                                color="text.disabled"
                                format={(d, l) =>
                                    t(
                                        "pages.admin.personas.photos.generate.noWorker.lastSeen",
                                        {
                                            time: smartDate({
                                                date: d,
                                                locale: l,
                                            }),
                                        },
                                    )
                                }
                            />
                        )}
                    </Box>
                )}

                {lost && !noWorker && (
                    <Box
                        sx={(theme) => ({
                            display: "flex",
                            flexDirection: "column",
                            gap: 0.75,
                            px: 1,
                            py: 0.75,
                            borderRadius: 1.5,
                            bgcolor: alpha(theme.palette.warning.main, 0.08),
                        })}
                    >
                        <StyledTypography
                            variant="caption"
                            color="warning.main"
                            fontWeight={700}
                        >
                            {t(
                                "pages.admin.personas.photos.generate.trigger.lost",
                            )}
                        </StyledTypography>
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                            lineHeight={1.4}
                        >
                            {t(
                                "pages.admin.personas.photos.generate.lost.hint",
                            )}{" "}
                            {lost.autoInSec > 0
                                ? t(
                                      "pages.admin.personas.photos.generate.lost.autoIn",
                                      { seconds: lost.autoInSec },
                                  )
                                : t(
                                      "pages.admin.personas.photos.generate.lost.soon",
                                  )}
                        </StyledTypography>
                        <Box>
                            <StyledButton
                                size="small"
                                variant="outlined"
                                color="warning"
                                startIcon={<RefreshIcon />}
                                onClick={() =>
                                    check.mutate(task.id, {
                                        onSuccess: (fresh) => {
                                            if (fresh.status === "RUNNING")
                                                snackbarInfo(
                                                    t(
                                                        "pages.admin.personas.photos.generate.lost.alive",
                                                    ),
                                                );
                                        },
                                    })
                                }
                                loading={check.isPending}
                                disabled={lost.canCheckInSec > 0}
                            >
                                {lost.canCheckInSec > 0
                                    ? t(
                                          "pages.admin.personas.photos.generate.lost.checkIn",
                                          { seconds: lost.canCheckInSec },
                                      )
                                    : t(
                                          "pages.admin.personas.photos.generate.lost.check",
                                      )}
                            </StyledButton>
                        </Box>
                    </Box>
                )}

                {/* ComfyUI не отвечает: подсказка и внеочередная проверка (таймер попыток не сбивает) */}
                {g.engineWait && (
                    <Box
                        sx={(theme) => ({
                            display: "flex",
                            flexDirection: "column",
                            gap: 0.75,
                            px: 1,
                            py: 0.75,
                            borderRadius: 1.5,
                            bgcolor: alpha(theme.palette.warning.main, 0.08),
                        })}
                    >
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                            lineHeight={1.4}
                        >
                            {t(
                                "pages.admin.personas.photos.generate.queue.waitingHint",
                            )}
                        </StyledTypography>
                        <Box>
                            <StyledButton
                                size="small"
                                variant="outlined"
                                color="warning"
                                startIcon={<RefreshIcon />}
                                onClick={handleProbe}
                                loading={probe.isPending}
                                disabled={task.cancelRequested}
                            >
                                {t(
                                    "pages.admin.personas.photos.generate.queue.probe",
                                )}
                            </StyledButton>
                        </Box>
                    </Box>
                )}

                {/* Ошибка — здесь же, с подробностями (жучок) */}
                {error && !g.active && !cancelled && (
                    <Box
                        sx={(theme) => ({
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 0.5,
                            px: 1,
                            py: 0.75,
                            borderRadius: 1.5,
                            bgcolor: alpha(theme.palette[tone].main, 0.08),
                        })}
                    >
                        <StyledTypography
                            variant="caption"
                            color={`${tone}.main`}
                            flex={1}
                            minWidth={0}
                            lineHeight={1.4}
                        >
                            {error}
                        </StyledTypography>
                        <ErrorDataButton errorData={task.errorData} />
                    </Box>
                )}

                <Box display="flex" gap={1} flexWrap="wrap">
                    {g.active && (
                        <StyledButton
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<StopCircleOutlinedIcon />}
                            onClick={handleCancel}
                            disabled={task.cancelRequested}
                            loading={cancel.isPending}
                        >
                            {t(
                                "pages.admin.personas.photos.generate.bar.cancelAll",
                            )}
                        </StyledButton>
                    )}
                    {/* «Продолжить» эту же задачу: готовые фото остаются, доделываются несделанные */}
                    {canResume && (
                        <StyledTooltip
                            title={t(
                                "pages.admin.personas.photos.generate.queue.resumeHint",
                                { count: g.retryCount },
                            )}
                        >
                            <StyledButton
                                size="small"
                                variant="contained"
                                startIcon={<PlayArrowIcon />}
                                onClick={() => resume.mutate(task.id)}
                                loading={resume.isPending}
                            >
                                {t(
                                    "pages.admin.personas.photos.generate.queue.resume",
                                    { count: g.retryCount },
                                )}
                            </StyledButton>
                        </StyledTooltip>
                    )}
                    {/* «Повторить» — всё заново с тем же промптом (новые seed) */}
                    {canRepeat && (
                        <StyledTooltip
                            title={t(
                                "pages.admin.personas.photos.generate.queue.repeatHint",
                                { count: g.repeatCount },
                            )}
                        >
                            <StyledButton
                                size="small"
                                variant={canResume ? "outlined" : "contained"}
                                startIcon={<ReplayIcon />}
                                onClick={handleRepeat}
                                loading={repeat.isPending}
                            >
                                {t(
                                    "pages.admin.personas.photos.generate.queue.repeat",
                                )}
                            </StyledButton>
                        </StyledTooltip>
                    )}
                    {!g.active && (
                        <StyledTooltip
                            title={t(
                                "pages.admin.personas.photos.generate.queue.dismiss",
                            )}
                        >
                            <StyledIconButton
                                size="small"
                                color="error"
                                aria-label={t(
                                    "pages.admin.personas.photos.generate.queue.dismiss",
                                )}
                                onClick={() => dismissGenerations([task.id])}
                                sx={{ ml: "auto" }}
                            >
                                <DeleteOutlineIcon fontSize="small" />
                            </StyledIconButton>
                        </StyledTooltip>
                    )}
                </Box>
            </StyledPaper>

            <Stack spacing={1}>
                {g.items.map((item) => (
                    <GenerationItemRow
                        key={item.index}
                        item={item}
                        cancelledTask={cancelled}
                        removing={
                            skip.isPending &&
                            skip.variables?.id === item.taskId &&
                            skip.variables.index === item.index
                        }
                        onRemove={
                            g.active && !task.cancelRequested
                                ? () =>
                                      skip.mutate({
                                          id: item.taskId,
                                          index: item.index,
                                      })
                                : undefined
                        }
                        onOpen={
                            item.image
                                ? () => onOpenImage(item.image!.id)
                                : undefined
                        }
                    />
                ))}
            </Stack>
        </Box>
    );
}

/** Настройки прошлого запуска для «Повторить» (битые — null, кнопки нет) */
function repeatParams(task: TaskDto):
    | (GenerateDatasetImagesDtoOutput & {
          datasetId: string;
          referenceIds?: string[];
      })
    | null {
    const parsed = GenerateDatasetImagesTaskParamsSchema.safeParse(task.params);
    return parsed.success ? parsed.data : null;
}

const modelOf = (models: AiModelDto[] | undefined, id: string | null) =>
    id ? models?.find((m) => m.id === id) : undefined;

/** «≈ 6 мин» — округляем до 5 с, чтобы цифры не прыгали каждую секунду */
const duration = (sec: number, locale: AvailableLanguage) =>
    formatDuration(Math.max(5, Math.round(sec / 5) * 5) * 1000, locale);
