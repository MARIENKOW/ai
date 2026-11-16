"use client";

import { useState } from "react";
import { Box, Grid, LinearProgress } from "@mui/material";
import { alpha } from "@mui/material/styles";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledButton } from "@/components/ui/StyledButton";
import { PaginationComponent } from "@/components/common/PaginationComponent";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";
import { TaskCard } from "@/components/task/TaskCard";
import { TaskDemoDialog } from "@/components/task/TaskDemoDialog";
import { useTaskEvents } from "@/components/task/TaskEventsProvider";
import { usePageClamp } from "@/hooks/tanstack/usePageClamp";
import { useUrlListState } from "@/hooks/tanstack/useUrlListState";
import { defaultTaskParams, useTasks } from "@/hooks/tanstack/useTasks";
import { TaskParams } from "@/lib/tanstack/listDefaults";
import { taskKeys } from "@/lib/tanstack/keys";

const FILTERS: TaskParams["status"][] = [
    "all",
    "active",
    "SUCCEEDED",
    "FAILED",
    "CANCELLED",
    "INTERRUPTED",
];

export default function TasksComponent() {
    const t = useTranslations();
    const queryClient = useQueryClient();
    const { admin } = useAdminAuth();
    const { connected } = useTaskEvents();
    const { page, setPage, filters, setFilter } =
        useUrlListState(defaultTaskParams);
    const { data, isFetching, error, refetch } = useTasks({ page, ...filters });
    usePageClamp(page, data?.meta.pageCount, setPage);
    const [demoOpen, setDemoOpen] = useState(false);

    return (
        <Box display="flex" flexDirection="column" flex={1} height="100%">
            {admin?.role === "SUPERADMIN" && (
                <TaskDemoDialog
                    open={demoOpen}
                    onClose={() => setDemoOpen(false)}
                />
            )}

            <Box
                display="flex"
                justifyContent="space-between"
                alignItems={{ xs: "initial", sm: "center" }}
                mb={1}
                flexDirection={{ xs: "column", sm: "row" }}
                gap={1}
            >
                <Box display="flex" alignItems="center" gap={1}>
                    <StyledTypography variant="h5" fontWeight={700}>
                        {t("pages.admin.tasks.name")}
                        {data?.meta.total ? ` · ${data.meta.total}` : ""}
                    </StyledTypography>
                    <StyledTooltip title={t("common.refresh")} placement="top">
                        <span>
                            <StyledIconButton
                                onClick={() => refetch()}
                                loading={isFetching}
                            >
                                <RefreshIcon />
                            </StyledIconButton>
                        </span>
                    </StyledTooltip>
                    {/* Живые обновления: зелёная точка — подключены */}
                    <StyledTooltip
                        title={t(
                            connected
                                ? "pages.admin.tasks.card.live"
                                : "pages.admin.tasks.card.offline",
                        )}
                        placement="top"
                    >
                        <Box
                            sx={(theme) => ({
                                width: 10,
                                height: 10,
                                borderRadius: "50%",
                                bgcolor: connected
                                    ? "success.main"
                                    : "warning.main",
                                boxShadow: `0 0 0 4px ${alpha(
                                    connected
                                        ? theme.palette.success.main
                                        : theme.palette.warning.main,
                                    0.2,
                                )}`,
                            })}
                        />
                    </StyledTooltip>
                </Box>
                {admin?.role === "SUPERADMIN" && (
                    <StyledButton
                        variant="outlined"
                        startIcon={<ScienceOutlinedIcon />}
                        onClick={() => setDemoOpen(true)}
                    >
                        {t("pages.admin.tasks.demo.button")}
                    </StyledButton>
                )}
            </Box>
            <StyledTypography variant="body2" color="text.secondary" mb={2}>
                {t("pages.admin.tasks.subtitle")}
            </StyledTypography>

            {/* Фильтр по статусу */}
            <Box display="flex" gap={0.75} flexWrap="wrap" mb={2}>
                {FILTERS.map((f) => {
                    const selected = filters.status === f;
                    return (
                        <StyledButton
                            key={f}
                            size="small"
                            variant={selected ? "contained" : "outlined"}
                            color={selected ? "primary" : "inherit"}
                            onClick={() => setFilter("status", f)}
                            sx={{ borderRadius: 999, textTransform: "none" }}
                        >
                            {t(`pages.admin.tasks.filter.${f}`)}
                        </StyledButton>
                    );
                })}
            </Box>

            <Box
                flex={1}
                display="flex"
                flexDirection="column"
                position="relative"
                gap={2}
                py={1}
            >
                {isFetching && (
                    <LinearProgress
                        sx={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                        }}
                    />
                )}
                {error && !data ? (
                    <ErrorHandlerElement
                        error={error}
                        reset={() =>
                            queryClient.invalidateQueries({
                                queryKey: taskKeys.all,
                            })
                        }
                    />
                ) : data && data.data.length === 0 ? (
                    <Box
                        py={8}
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        gap={1}
                        color="text.disabled"
                    >
                        <TaskAltIcon sx={{ fontSize: 56 }} />
                        <StyledTypography
                            variant="h6"
                            fontWeight={700}
                            color="text.primary"
                        >
                            {t(
                                filters.status === "all"
                                    ? "pages.admin.tasks.empty"
                                    : "pages.admin.tasks.emptyFiltered",
                            )}
                        </StyledTypography>
                    </Box>
                ) : (
                    <Grid
                        container
                        spacing={1.5}
                        columns={{ xs: 1, md: 2, xl: 3 }}
                    >
                        {data?.data.map((task) => (
                            <Grid size={1} key={task.id}>
                                <TaskCard task={task} />
                            </Grid>
                        ))}
                    </Grid>
                )}
                <PaginationComponent
                    page={page}
                    count={data?.meta.pageCount ?? 1}
                    onChange={setPage}
                    disabled={isFetching}
                />
            </Box>
        </Box>
    );
}
