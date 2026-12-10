"use client";

import { useState } from "react";
import { Box, LinearProgress, Popover } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { taskStage, taskTypeName } from "@/components/task/taskText";
import { taskHref } from "@/components/task/taskHref";
import { useActiveTaskCount, useActiveTasks } from "@/hooks/tanstack/useTasks";

const spin = keyframes`from { transform: rotate(0deg); } to { transform: rotate(360deg); }`;

/** Индикатор в шапке: «⟳ 2» — по клику короткий список задач в работе. Скрыт, если задач нет */
export function TaskIndicator() {
    const t = useTranslations();
    const { data: count } = useActiveTaskCount();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const { data } = useActiveTasks();

    if (!count) return null;

    return (
        <>
            <StyledButton
                size="small"
                variant="outlined"
                onClick={(e) => setAnchor(e.currentTarget)}
                startIcon={
                    <AutorenewIcon
                        sx={{ animation: `${spin} 1.2s linear infinite` }}
                    />
                }
                sx={{ minWidth: 0, borderRadius: 999, px: 1.5 }}
                aria-label={t("pages.admin.tasks.indicator.active", { count })}
            >
                {count}
            </StyledButton>
            <Popover
                open={!!anchor}
                anchorEl={anchor}
                onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{
                    paper: { sx: { width: 320, borderRadius: 3, mt: 1 } },
                }}
            >
                <Box p={1.5}>
                    <StyledTypography
                        variant="subtitle2"
                        fontWeight={700}
                        mb={1}
                    >
                        {t("pages.admin.tasks.indicator.active", { count })}
                    </StyledTypography>
                    <Box display="flex" flexDirection="column" gap={1.25}>
                        {(data?.data ?? []).slice(0, 5).map((task) => {
                            const href = taskHref(task, true);
                            return (
                                <Box
                                    key={task.id}
                                    // Нажал — туда, где задача видна (набор с открытой шторкой)
                                    {...(href && {
                                        component: Link,
                                        href,
                                        onClick: () => setAnchor(null),
                                    })}
                                    sx={{
                                        display: "block",
                                        color: "inherit",
                                        textDecoration: "none",
                                        borderRadius: 1.5,
                                        mx: -0.75,
                                        px: 0.75,
                                        py: 0.5,
                                        ...(href && {
                                            "&:hover": {
                                                bgcolor: "action.hover",
                                            },
                                        }),
                                    }}
                                >
                                    <Box
                                        display="flex"
                                        justifyContent="space-between"
                                        gap={1}
                                    >
                                        <StyledTypography
                                            variant="body2"
                                            fontWeight={600}
                                            noWrap
                                        >
                                            {taskTypeName(t, task)}
                                            {task.persona
                                                ? ` · ${task.persona.name}`
                                                : ""}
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
                                    <StyledTypography
                                        variant="caption"
                                        color="text.secondary"
                                        noWrap
                                        display="block"
                                    >
                                        {taskStage(t, task) ??
                                            t(`tasks.status.${task.status}`)}
                                    </StyledTypography>
                                    <LinearProgress
                                        variant={
                                            task.status === "RUNNING"
                                                ? "determinate"
                                                : "indeterminate"
                                        }
                                        value={task.progress}
                                        sx={{
                                            height: 4,
                                            borderRadius: 2,
                                            mt: 0.5,
                                        }}
                                    />
                                </Box>
                            );
                        })}
                    </Box>
                </Box>
            </Popover>
        </>
    );
}
