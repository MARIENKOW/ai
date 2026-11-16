"use client";

import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import DoNotDisturbOnOutlinedIcon from "@mui/icons-material/DoNotDisturbOnOutlined";
import PowerOffOutlinedIcon from "@mui/icons-material/PowerOffOutlined";
import { keyframes } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import { TaskStatus } from "@myorg/shared/dto";
import { StyledChip } from "@/components/ui/StyledChip";

const spin = keyframes`from { transform: rotate(0deg); } to { transform: rotate(360deg); }`;

export const TASK_STATUS_COLOR = {
    QUEUED: "default",
    RUNNING: "info",
    SUCCEEDED: "success",
    FAILED: "error",
    CANCELLED: "default",
    INTERRUPTED: "warning",
} as const satisfies Record<TaskStatus, string>;

const ICON: Record<TaskStatus, React.ReactElement> = {
    QUEUED: <HourglassEmptyIcon />,
    RUNNING: (
        <AutorenewIcon sx={{ animation: `${spin} 1.2s linear infinite` }} />
    ),
    SUCCEEDED: <CheckCircleOutlineIcon />,
    FAILED: <ErrorOutlineIcon />,
    CANCELLED: <DoNotDisturbOnOutlinedIcon />,
    INTERRUPTED: <PowerOffOutlinedIcon />,
};

export function TaskStatusChip({ status }: { status: TaskStatus }) {
    const t = useTranslations();
    return (
        <StyledChip
            size="small"
            variant="outlined"
            icon={ICON[status]}
            color={TASK_STATUS_COLOR[status]}
            label={t(`tasks.status.${status}`)}
            sx={{ fontWeight: 600, flexShrink: 0 }}
        />
    );
}
