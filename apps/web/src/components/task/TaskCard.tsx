"use client";

import { Box, LinearProgress } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import ReplayIcon from "@mui/icons-material/Replay";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SubjectIcon from "@mui/icons-material/Subject";
import { useTranslations } from "next-intl";
import { formatDuration, intervalToDuration } from "date-fns";
import { TaskDto, TaskType } from "@myorg/shared/dto";
import { smartDate } from "@myorg/shared/utils";
import { Link } from "@/i18n/navigation";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledChip } from "@/components/ui/StyledChip";
import { ClientDate } from "@/components/common/ClientDate";
import { ErrorDataButton } from "@/components/common/ErrorDataDialog";
import { personaTabHref } from "@/components/persona/PersonaTabs";
import {
    TaskStatusChip,
    TASK_STATUS_COLOR,
} from "@/components/task/TaskStatusChip";
import { taskError, taskStage, taskTypeName } from "@/components/task/taskText";
import { useConfirm } from "@/hooks/useConfirm";
import {
    isActiveTask,
    useCancelTask,
    useRetryTask,
} from "@/hooks/tanstack/useTasks";
import { RETRYABLE_TASK_STATUSES } from "@myorg/shared/dto";

const TYPE_ICON: Record<TaskType, React.ReactElement> = {
    DEMO: <ScienceOutlinedIcon />,
    GENERATE_DATASET_IMAGES: <AutoAwesomeIcon />,
    DESCRIBE_DATASET_IMAGES: <SubjectIcon />,
};

/** Сколько заняла задача: «1 мин 20 с» */
const took = (task: TaskDto) => {
    if (!task.startedAt || !task.finishedAt) return null;
    const d = intervalToDuration({
        start: new Date(task.startedAt),
        end: new Date(task.finishedAt),
    });
    return (
        formatDuration(d, {
            format: ["hours", "minutes", "seconds"],
            zero: false,
        }) || "< 1 s"
    );
};

export function TaskCard({ task }: { task: TaskDto }) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const cancel = useCancelTask();
    const retry = useRetryTask();

    const active = isActiveTask(task);
    const stage = taskStage(t, task);
    const error = taskError(t, task);
    const color = TASK_STATUS_COLOR[task.status];
    const duration = took(task);

    const handleCancel = async () => {
        const ok = await confirm({
            title: t("pages.admin.tasks.actions.cancelTitle"),
            description: t("pages.admin.tasks.actions.cancelHint"),
        });
        if (ok) cancel.mutate(task.id);
    };

    return (
        <>
            {confirmDialog}
            <Box
                sx={(theme) => ({
                    p: 2,
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor:
                        color === "default"
                            ? "divider"
                            : alpha(theme.palette[color].main, 0.4),
                    bgcolor: "background.paper",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                    transition: "border-color 0.2s",
                })}
            >
                {/* Шапка: тип, персона, статус */}
                <Box display="flex" alignItems="flex-start" gap={1.5}>
                    <Box
                        sx={(theme) => ({
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            color: "primary.main",
                            bgcolor: alpha(theme.palette.primary.main, 0.1),
                        })}
                    >
                        {TYPE_ICON[task.type]}
                    </Box>
                    <Box flex={1} minWidth={0}>
                        <Box
                            display="flex"
                            alignItems="center"
                            gap={0.75}
                            flexWrap="wrap"
                        >
                            <StyledTypography
                                variant="subtitle1"
                                fontWeight={700}
                                noWrap
                            >
                                {taskTypeName(t, task)}
                            </StyledTypography>
                            {task.retryOfId && (
                                <StyledChip
                                    size="small"
                                    variant="outlined"
                                    label={t("pages.admin.tasks.card.retryOf")}
                                    sx={{ height: 20, fontSize: 11 }}
                                />
                            )}
                        </Box>
                        <Box
                            display="flex"
                            flexWrap="wrap"
                            columnGap={1.5}
                            rowGap={0.25}
                            mt={0.25}
                        >
                            {task.persona && (
                                <Box
                                    component={Link}
                                    href={personaTabHref(task.persona.id)}
                                    sx={{
                                        typography: "caption",
                                        color: "primary.main",
                                        textDecoration: "none",
                                        "&:hover": {
                                            textDecoration: "underline",
                                        },
                                    }}
                                >
                                    {task.persona.name}
                                </Box>
                            )}
                            <ClientDate
                                date={task.createdAt}
                                variant="caption"
                                color="text.secondary"
                                format={(d, locale) =>
                                    t("pages.admin.tasks.card.created", {
                                        time: smartDate({ date: d, locale }),
                                    })
                                }
                            />
                            {task.owner && (
                                <Box
                                    display="flex"
                                    alignItems="center"
                                    gap={0.25}
                                    color="text.disabled"
                                >
                                    <PersonOutlineIcon sx={{ fontSize: 13 }} />
                                    <StyledTypography variant="caption">
                                        {task.owner.email}
                                    </StyledTypography>
                                </Box>
                            )}
                        </Box>
                    </Box>
                    <TaskStatusChip status={task.status} />
                </Box>

                {/* Прогресс — пока задача в работе */}
                {active && (
                    <Box display="flex" flexDirection="column" gap={0.5}>
                        <Box
                            display="flex"
                            justifyContent="space-between"
                            gap={1}
                        >
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                                noWrap
                            >
                                {task.cancelRequested
                                    ? t("pages.admin.tasks.card.cancelling")
                                    : (stage ??
                                      t(`tasks.status.${task.status}`))}
                            </StyledTypography>
                            {task.status === "RUNNING" && (
                                <StyledTypography
                                    variant="caption"
                                    fontWeight={700}
                                >
                                    {task.progress}%
                                </StyledTypography>
                            )}
                        </Box>
                        <LinearProgress
                            variant={
                                task.status === "RUNNING"
                                    ? "determinate"
                                    : "indeterminate"
                            }
                            value={task.progress}
                            color={task.cancelRequested ? "warning" : "primary"}
                            sx={{ height: 6, borderRadius: 3 }}
                        />
                    </Box>
                )}

                {/* Ошибка / прерывание */}
                {error && !active && (
                    <Box
                        sx={(theme) => ({
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 0.5,
                            px: 1.25,
                            py: 0.75,
                            borderRadius: 1.5,
                            bgcolor: alpha(
                                theme.palette[
                                    task.status === "INTERRUPTED"
                                        ? "warning"
                                        : "error"
                                ].main,
                                0.08,
                            ),
                        })}
                    >
                        <StyledTypography
                            variant="body2"
                            color={
                                task.status === "INTERRUPTED"
                                    ? "warning.main"
                                    : "error.main"
                            }
                            flex={1}
                            minWidth={0}
                        >
                            {error}
                        </StyledTypography>
                        <ErrorDataButton errorData={task.errorData} />
                    </Box>
                )}

                {/* Низ: время и действия */}
                <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                    <Box
                        flex={1}
                        minWidth={0}
                        display="flex"
                        columnGap={1.5}
                        flexWrap="wrap"
                    >
                        {duration && (
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                            >
                                {t("pages.admin.tasks.card.took", { duration })}
                            </StyledTypography>
                        )}
                        {task.attempts > 1 && (
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                            >
                                {t("pages.admin.tasks.card.attempt", {
                                    count: task.attempts,
                                })}
                            </StyledTypography>
                        )}
                    </Box>
                    {active && (
                        <StyledButton
                            size="small"
                            color="inherit"
                            startIcon={<CloseIcon />}
                            onClick={handleCancel}
                            disabled={task.cancelRequested}
                            loading={cancel.isPending}
                        >
                            {t("pages.admin.tasks.actions.cancel")}
                        </StyledButton>
                    )}
                    {RETRYABLE_TASK_STATUSES.includes(task.status) && (
                        <StyledButton
                            size="small"
                            variant="outlined"
                            startIcon={<ReplayIcon />}
                            onClick={() => retry.mutate(task.id)}
                            loading={retry.isPending}
                        >
                            {t("pages.admin.tasks.actions.retry")}
                        </StyledButton>
                    )}
                </Box>
            </Box>
        </>
    );
}
