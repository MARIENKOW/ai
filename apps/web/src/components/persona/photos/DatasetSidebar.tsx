"use client";

import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import PhotoOutlinedIcon from "@mui/icons-material/PhotoOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { useDndContext, useDroppable } from "@dnd-kit/core";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import {
    datasetDropId,
    useDatasetName,
} from "@/components/persona/photos/useDatasetName";

interface Props {
    datasets: PersonaDatasetDto[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    onCreate: () => void;
    creating?: boolean;
}

/** Пункт набора — и кнопка выбора, и цель для перетаскивания фото */
function DatasetItem({
    dataset,
    active,
    onSelect,
}: {
    dataset: PersonaDatasetDto;
    active: boolean;
    onSelect: () => void;
}) {
    const t = useTranslations();
    const nameOf = useDatasetName();
    const reserve = dataset.kind === "RESERVE";
    // В текущий набор переносить нельзя — он не цель
    const { setNodeRef, isOver } = useDroppable({
        id: datasetDropId(dataset.id),
        disabled: active,
    });
    const { active: dragging } = useDndContext();
    const canDrop = !!dragging && !active;

    return (
        <Box
            ref={setNodeRef}
            component="button"
            type="button"
            onClick={onSelect}
            sx={(theme) => ({
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 1.25,
                p: 0.75,
                pr: 1.5,
                minWidth: { xs: 180, md: 0 },
                borderRadius: 2,
                border: "1px solid",
                borderStyle: canDrop ? "dashed" : "solid",
                borderColor: isOver || active ? "primary.main" : "divider",
                bgcolor: isOver
                    ? alpha(theme.palette.primary.main, 0.16)
                    : active
                      ? alpha(theme.palette.primary.main, 0.08)
                      : "background.paper",
                transform: isOver ? "scale(1.02)" : "none",
                color: "text.primary",
                textAlign: "left",
                cursor: "pointer",
                transition: "all 0.15s",
                "&:hover": { borderColor: "primary.main" },
            })}
        >
            <Box
                sx={(theme) => ({
                    width: 44,
                    height: 44,
                    borderRadius: 1.5,
                    overflow: "hidden",
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    bgcolor: reserve
                        ? alpha(theme.palette.warning.main, 0.12)
                        : "action.hover",
                    color: reserve ? "warning.main" : "text.disabled",
                })}
            >
                {reserve ? (
                    <Inventory2OutlinedIcon fontSize="small" />
                ) : dataset.cover ? (
                    <Box
                        component="img"
                        src={dataset.cover.url}
                        alt=""
                        sx={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                        }}
                    />
                ) : (
                    <PhotoOutlinedIcon fontSize="small" />
                )}
            </Box>
            <Box minWidth={0}>
                <StyledTypography variant="body2" fontWeight={700} noWrap>
                    {nameOf(dataset)}
                </StyledTypography>
                <StyledTypography
                    variant="caption"
                    color={isOver ? "primary.main" : "text.secondary"}
                    fontWeight={isOver ? 700 : 400}
                >
                    {isOver
                        ? t("pages.admin.personas.photos.move.dropHere")
                        : t("pages.admin.personas.photos.photosCount", {
                              count: dataset.imageCount,
                          })}
                </StyledTypography>
            </Box>
        </Box>
    );
}

/** Список наборов: колонка на компьютере, горизонтальная лента на телефоне; «Запас» — последним */
export function DatasetSidebar({
    datasets,
    selectedId,
    onSelect,
    onCreate,
    creating,
}: Props) {
    const t = useTranslations();
    const regular = datasets.filter((d) => d.kind !== "RESERVE");
    const reserve = datasets.find((d) => d.kind === "RESERVE");

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ px: 0.5, display: { xs: "none", md: "block" } }}
            >
                {t("pages.admin.personas.photos.sets")}
            </StyledTypography>

            <Box
                sx={{
                    display: "flex",
                    flexDirection: { xs: "row", md: "column" },
                    gap: 0.75,
                    overflowX: { xs: "auto", md: "visible" },
                    pb: { xs: 0.5, md: 0 },
                }}
            >
                {regular.map((d) => (
                    <DatasetItem
                        key={d.id}
                        dataset={d}
                        active={d.id === selectedId}
                        onSelect={() => onSelect(d.id)}
                    />
                ))}

                <StyledButton
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={onCreate}
                    loading={creating}
                    sx={{
                        flexShrink: 0,
                        borderStyle: "dashed",
                        whiteSpace: "nowrap",
                    }}
                >
                    {t("pages.admin.personas.photos.newSet")}
                </StyledButton>

                {reserve && (
                    <Box
                        sx={{
                            mt: { md: 1 },
                            pt: { md: 1 },
                            borderTop: { md: "1px solid" },
                            borderColor: { md: "divider" },
                            flexShrink: 0,
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        <DatasetItem
                            dataset={reserve}
                            active={reserve.id === selectedId}
                            onSelect={() => onSelect(reserve.id)}
                        />
                    </Box>
                )}
            </Box>
        </Box>
    );
}
