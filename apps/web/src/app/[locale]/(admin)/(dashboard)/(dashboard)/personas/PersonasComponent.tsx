"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { personaTabHref } from "@/components/persona/PersonaTabs";
import {
    Badge,
    Box,
    DialogContent,
    DialogTitle,
    LinearProgress,
} from "@mui/material";
import { useTranslations } from "next-intl";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import FilterListIcon from "@mui/icons-material/FilterList";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledChip } from "@/components/ui/StyledChip";
import { PaginationComponent } from "@/components/common/PaginationComponent";
import { SearchField } from "@/components/common/SearchField";
import PersonaCreateForm from "@/components/form/PersonaCreateForm";
import {
    usePersonas,
    defaultPersonaParams,
} from "@/hooks/tanstack/usePersonas";
import { usePageClamp } from "@/hooks/tanstack/usePageClamp";
import { useUrlListState } from "@/hooks/tanstack/useUrlListState";
import { PersonaList } from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/personas/PersonaList";
import { PersonaFiltersDrawer } from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/personas/PersonaFiltersDrawer";

export default function PersonasComponent() {
    const t = useTranslations();
    const router = useRouter();
    const { page, setPage, filters, setFilter, resetFilters } =
        useUrlListState(defaultPersonaParams);
    const { data, isFetching, error, refetch } = usePersonas({
        page,
        ...filters,
    });
    usePageClamp(page, data?.meta.pageCount, setPage);
    const [createOpen, setCreateOpen] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);

    const activeFilterCount =
        (filters.sortBy !== defaultPersonaParams.sortBy ? 1 : 0) +
        (filters.order !== defaultPersonaParams.order ? 1 : 0);

    // Почта админа для чипа фильтра — из первой карточки (у SUPERADMIN owner заполнен)
    const ownerEmail = data?.data[0]?.owner?.email;

    return (
        <Box display="flex" flexDirection="column" flex={1} height="100%">
            <PersonaFiltersDrawer
                open={filtersOpen}
                onClose={() => setFiltersOpen(false)}
                filters={filters}
                setFilter={setFilter}
                resetFilters={resetFilters}
            />

            <Box
                display="flex"
                justifyContent="space-between"
                alignItems={{ xs: "initial", sm: "center" }}
                mb={2}
                flexDirection={{ xs: "column", sm: "row" }}
                gap={1}
            >
                <Box display="flex" alignItems="center" gap={1}>
                    <StyledTypography variant="h5" fontWeight={700}>
                        {t("pages.admin.personas.name")}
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
                    <StyledTooltip title={t("common.filters")} placement="top">
                        <span>
                            <StyledIconButton
                                size="small"
                                onClick={() => setFiltersOpen(true)}
                            >
                                <Badge
                                    badgeContent={activeFilterCount}
                                    color="primary"
                                >
                                    <FilterListIcon />
                                </Badge>
                            </StyledIconButton>
                        </span>
                    </StyledTooltip>
                </Box>
                <StyledButton
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setCreateOpen(true)}
                >
                    {t("pages.admin.personas.actions.create")}
                </StyledButton>
            </Box>

            <Box mb={2} display="flex" flexDirection="column" gap={1}>
                <SearchField
                    value={filters.query}
                    onChange={(v) => setFilter("query", v)}
                />
                {filters.ownerId && (
                    <Box>
                        <StyledChip
                            icon={<PersonOutlineIcon />}
                            label={t("pages.admin.personas.owner", {
                                email: ownerEmail ?? "…",
                            })}
                            onDelete={() => setFilter("ownerId", "")}
                            color="primary"
                            variant="outlined"
                        />
                    </Box>
                )}
            </Box>

            <Box
                flex={1}
                display="flex"
                flexDirection="column"
                position="relative"
                gap={2}
                py={2}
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
                <PersonaList
                    data={data?.data}
                    error={error}
                    filtered={!!filters.query || !!filters.ownerId}
                    onCreate={() => setCreateOpen(true)}
                />
                <PaginationComponent
                    page={page}
                    count={data?.meta.pageCount ?? 1}
                    onChange={setPage}
                    disabled={isFetching}
                />
            </Box>

            <StyledDialog
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle sx={{ pb: 1 }}>
                    {t("pages.admin.personas.form.title")}
                </DialogTitle>
                <DialogContent sx={{ pt: "7px !important" }}>
                    <PersonaCreateForm
                        onCancel={() => setCreateOpen(false)}
                        onCreated={(p) => router.push(personaTabHref(p.id))}
                    />
                </DialogContent>
            </StyledDialog>
        </Box>
    );
}
