"use client";

import { Box, LinearProgress } from "@mui/material";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import { useTranslations } from "next-intl";
import { TaskDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { taskStage } from "@/components/task/taskText";
import { useConfirm } from "@/hooks/useConfirm";

/** Ход задачи «Обучение LoRA»: этап и прогресс, «Остановить» (через LoRA: AI-Toolkit + задача) */
export function LoraTaskBar({
    task,
    onStop,
    stopping = false,
}: {
    task: TaskDto;
    onStop: () => void;
    stopping?: boolean;
}) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const stage = taskStage(t, task);

    const stop = async () => {
        const ok = await confirm({
            title: t("pages.admin.personas.lorasTab.card.stopConfirm"),
            description: t("pages.admin.personas.lorasTab.card.stopWarning"),
        });
        if (ok) onStop();
    };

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
                    {task.cancelRequested
                        ? t("pages.admin.personas.lorasTab.live.stopping")
                        : (stage ?? t(`tasks.status.${task.status}`))}
                </StyledTypography>
                <StyledTypography variant="caption" color="text.secondary">
                    {task.progress}%
                </StyledTypography>
                <StyledButton
                    size="small"
                    color="error"
                    startIcon={<StopCircleOutlinedIcon />}
                    loading={stopping}
                    disabled={task.cancelRequested}
                    onClick={stop}
                >
                    {t("pages.admin.personas.lorasTab.card.stop")}
                </StyledButton>
            </Box>
            <LinearProgress
                variant={
                    task.status === "QUEUED" ? "indeterminate" : "determinate"
                }
                value={task.progress}
                sx={{ height: 6, borderRadius: 3 }}
            />
        </Box>
    );
}
