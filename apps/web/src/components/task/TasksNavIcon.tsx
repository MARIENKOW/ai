"use client";

import { Badge } from "@mui/material";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import { useActiveTaskCount } from "@/hooks/tanstack/useTasks";

/** Иконка «Задачи» в сайдбаре со счётчиком задач в работе */
export function TasksNavIcon() {
    const { data: count } = useActiveTaskCount();
    return (
        <Badge badgeContent={count} color="primary" max={99} invisible={!count}>
            <TaskAltIcon />
        </Badge>
    );
}
