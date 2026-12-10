"use client";

import { Box, LinearProgress } from "@mui/material";
import { alpha } from "@mui/material/styles";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CloudOffOutlinedIcon from "@mui/icons-material/CloudOffOutlined";
import { useTranslations } from "next-intl";
import { LoraDto, TaskDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";
import { LoraTaskBar } from "@/components/persona/loras/LoraTaskBar";
import { useConfirm } from "@/hooks/useConfirm";
import { isActiveTask, useResumeTask } from "@/hooks/tanstack/useTasks";
import { useStopLora } from "@/hooks/tanstack/useLoras";

/** Ключ перевода (tasks.* / pages.*) → текст; иначе — как есть */
const useReason = () => {
    const t = useTranslations();
    return (value: string | null) =>
        !value
            ? null
            : value.startsWith("tasks.") || value.startsWith("pages.")
              ? t(value as never)
              : value;
};

interface Props {
    lora: LoraDto;
    /** Задача обучения этой LoRA (если ещё в списке недавних) */
    task?: TaskDto;
}

/**
 * Что с обучением LoRA — всегда явно:
 * учится (ход нашей задачи или, если она не следит, — прямо из AI-Toolkit, с «Остановить»);
 * AI-Toolkit не отвечает; упала (причина, сообщение AI-Toolkit, сырая ошибка, «Продолжить»);
 * остановлена (на каком шаге, что сохранилось, «Продолжить»); готова.
 * Если сайт обучение уже не ведёт, а задача в AI-Toolkit ещё идёт — пометка и «Остановить».
 */
export function LoraStatus({ lora, task }: Props) {
    const t = useTranslations();
    const reason = useReason();
    const { confirm, confirmDialog } = useConfirm();
    const stop = useStopLora(lora.personaId);
    const resume = useResumeTask();

    const askStop = async () => {
        const ok = await confirm({
            title: t("pages.admin.personas.lorasTab.card.stopConfirm"),
            description: t("pages.admin.personas.lorasTab.card.stopWarning"),
        });
        if (ok) stop.mutate(lora.id);
    };

    // «Продолжить»: та же задача AI-Toolkit — с последнего сохранённого чекпоинта.
    // Задача ушла из списка недавних — всё равно можно: решает сервер
    const canResume = !!lora.taskId && (!task || task.canResume);
    const resumeButton = canResume && (
        <StyledTooltip
            title={t("pages.admin.personas.lorasTab.card.resumeHint")}
            placement="top"
        >
            <span>
                <StyledButton
                    size="small"
                    variant="contained"
                    startIcon={<PlayArrowIcon />}
                    loading={resume.isPending}
                    onClick={() => resume.mutate(lora.taskId!)}
                >
                    {t("pages.admin.personas.lorasTab.card.resume")}
                </StyledButton>
            </span>
        </StyledTooltip>
    );

    // Следит наша задача (учится или после «Продолжить» ждёт очереди) — её ход
    if (task && isActiveTask(task)) {
        return (
            <LoraTaskBar
                task={task}
                onStop={() => stop.mutate(lora.id)}
                stopping={stop.isPending}
            />
        );
    }

    // ── Учится ────────────────────────────────────────────────────────────────
    if (lora.status === "TRAINING") {
        const live = lora.live;
        if (!live) return null;
        if (live.state === "offline") {
            return (
                <Panel color="warning" icon={<CloudOffOutlinedIcon />}>
                    <StyledTypography variant="body2" fontWeight={600}>
                        {t("pages.admin.personas.lorasTab.live.offline")}
                    </StyledTypography>
                </Panel>
            );
        }
        const percent =
            live.totalSteps > 0
                ? Math.min(100, Math.round((live.step / live.totalSteps) * 100))
                : 0;
        const text =
            live.state === "queued"
                ? t("pages.admin.personas.lorasTab.live.queued")
                : live.state === "stopping"
                  ? t("pages.admin.personas.lorasTab.live.stopping")
                  : live.step === 0
                    ? t("pages.admin.personas.lorasTab.live.starting", {
                          info: live.info ?? "…",
                      })
                    : t(
                          live.speed
                              ? "pages.admin.personas.lorasTab.live.runningSpeed"
                              : "pages.admin.personas.lorasTab.live.running",
                          {
                              step: live.step,
                              total: live.totalSteps,
                              speed: live.speed ?? "",
                          },
                      );
        return (
            <Box display="flex" flexDirection="column" gap={0.75}>
                {confirmDialog}
                <Box display="flex" alignItems="center" gap={1}>
                    <StyledTypography
                        variant="body2"
                        fontWeight={600}
                        flex={1}
                        minWidth={0}
                        sx={{ overflowWrap: "anywhere" }}
                    >
                        {text}
                    </StyledTypography>
                    <StyledTypography variant="caption" color="text.secondary">
                        {percent}%
                    </StyledTypography>
                    {live.state !== "stopping" && (
                        <StyledButton
                            size="small"
                            color="error"
                            startIcon={<StopCircleOutlinedIcon />}
                            loading={stop.isPending}
                            onClick={askStop}
                        >
                            {t("pages.admin.personas.lorasTab.card.stop")}
                        </StyledButton>
                    )}
                </Box>
                <LinearProgress
                    variant={
                        live.state === "running" && live.step > 0
                            ? "determinate"
                            : "indeterminate"
                    }
                    value={percent}
                    sx={{ height: 6, borderRadius: 3 }}
                />
                <StyledTypography variant="caption" color="text.secondary">
                    {t("pages.admin.personas.lorasTab.live.detached")}
                </StyledTypography>
            </Box>
        );
    }

    // Сайт обучение уже не ведёт, а у AI-Toolkit его задача ещё идёт — показываем правду
    const detached = lora.live && lora.live.state !== "offline" && (
        <Box
            display="flex"
            alignItems="center"
            gap={1}
            flexWrap="wrap"
            sx={{ mt: 0.5 }}
        >
            {confirmDialog}
            <StyledTypography
                variant="body2"
                fontWeight={600}
                color="warning.main"
                flex={1}
                minWidth={0}
                sx={{ overflowWrap: "anywhere" }}
            >
                {lora.live.state === "stopping"
                    ? t("pages.admin.personas.lorasTab.live.detachedStopping")
                    : lora.live.state === "queued"
                      ? t("pages.admin.personas.lorasTab.live.detachedQueued")
                      : t(
                            "pages.admin.personas.lorasTab.live.detachedRunning",
                            {
                                step: lora.live.step,
                                total: lora.live.totalSteps,
                            },
                        )}
            </StyledTypography>
            {lora.live.state !== "stopping" && (
                <StyledButton
                    size="small"
                    color="error"
                    startIcon={<StopCircleOutlinedIcon />}
                    loading={stop.isPending}
                    onClick={askStop}
                >
                    {t("pages.admin.personas.lorasTab.card.stop")}
                </StyledButton>
            )}
        </Box>
    );

    const kept = lora.checkpoints.length > 0;
    const atStep = t("pages.admin.personas.lorasTab.outcome.atStep", {
        step: lora.lastStep,
        total: lora.totalSteps,
    });
    const trainerInfo =
        typeof lora.errorData?.info === "string" && lora.errorData.info
            ? lora.errorData.info
            : null;
    const errorData = lora.errorData ?? task?.errorData ?? null;

    // ── Упала ─────────────────────────────────────────────────────────────────
    if (lora.status === "FAILED") {
        return (
            <Panel color="error" icon={<ErrorOutlineIcon />}>
                <Box
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    flexWrap="wrap"
                >
                    <StyledTypography variant="body2" fontWeight={700}>
                        {t("pages.admin.personas.lorasTab.outcome.failed")} ·{" "}
                        {atStep}
                    </StyledTypography>
                    <ErrorDataButton errorData={errorData} />
                </Box>
                {reason(lora.error) && (
                    <StyledTypography variant="body2">
                        {reason(lora.error)}
                    </StyledTypography>
                )}
                {trainerInfo && (
                    <StyledTypography
                        variant="caption"
                        color="text.secondary"
                        sx={{ overflowWrap: "anywhere" }}
                    >
                        {t(
                            "pages.admin.personas.lorasTab.outcome.trainerMessage",
                            { info: trainerInfo },
                        )}
                    </StyledTypography>
                )}
                <StyledTypography variant="caption" color="text.secondary">
                    {t(
                        kept
                            ? "pages.admin.personas.lorasTab.outcome.kept"
                            : "pages.admin.personas.lorasTab.outcome.nothing",
                    )}
                </StyledTypography>
                {detached}
                {resumeButton && <Box>{resumeButton}</Box>}
            </Panel>
        );
    }

    // ── Остановлена ───────────────────────────────────────────────────────────
    if (lora.status === "CANCELLED") {
        return (
            <Panel color="warning" icon={<PauseCircleOutlineIcon />}>
                <StyledTypography variant="body2" fontWeight={700}>
                    {t("pages.admin.personas.lorasTab.outcome.cancelled")} ·{" "}
                    {atStep}
                </StyledTypography>
                {reason(lora.error) && (
                    <StyledTypography variant="body2">
                        {reason(lora.error)}
                    </StyledTypography>
                )}
                <StyledTypography variant="caption" color="text.secondary">
                    {t(
                        kept
                            ? "pages.admin.personas.lorasTab.outcome.kept"
                            : "pages.admin.personas.lorasTab.outcome.nothing",
                    )}
                </StyledTypography>
                {detached}
                {resumeButton && <Box>{resumeButton}</Box>}
            </Panel>
        );
    }

    // ── Готова ────────────────────────────────────────────────────────────────
    return (
        <Panel color="success" icon={<CheckCircleOutlineIcon />}>
            <StyledTypography variant="body2" fontWeight={700}>
                {t("pages.admin.personas.lorasTab.outcome.ready")} ·{" "}
                {t("pages.admin.personas.lorasTab.outcome.checkpoints", {
                    count: lora.checkpoints.length,
                })}
            </StyledTypography>
            {detached}
        </Panel>
    );
}

/** Цветная плашка состояния */
function Panel({
    color,
    icon,
    children,
}: {
    color: "error" | "warning" | "success";
    icon: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <Box
            sx={(theme) => ({
                display: "flex",
                gap: 1.5,
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",
                borderColor: alpha(theme.palette[color].main, 0.4),
                bgcolor: alpha(theme.palette[color].main, 0.08),
            })}
        >
            <Box sx={{ color: `${color}.main`, display: "flex", pt: 0.25 }}>
                {icon}
            </Box>
            <Box
                display="flex"
                flexDirection="column"
                gap={0.5}
                minWidth={0}
                flex={1}
            >
                {children}
            </Box>
        </Box>
    );
}
