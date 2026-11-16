"use client";

import { useState } from "react";
import { Box, ListItemIcon } from "@mui/material";
import { alpha } from "@mui/material/styles";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ModelTrainingIcon from "@mui/icons-material/ModelTraining";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto, PersonaModelDto } from "@myorg/shared/dto";
import { Link } from "@/i18n/navigation";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { PURPOSE_ICON } from "@/components/form/PersonaModelForm";
import { personaTabHref } from "@/components/persona/PersonaTabs";
import { useConfirm } from "@/hooks/useConfirm";
import { CopyToClipboard } from "@/components/features/CopyToClipboard";
import { useDeletePersonaModel } from "@/hooks/tanstack/usePersonaModels";

/** Минимум фото в наборе, чтобы обучение имело смысл (как жёлтая зона в DatasetProgress) */
const MIN_PHOTOS = 15;

interface Props {
    model: PersonaModelDto;
    /** Набор модели из списка наборов — для счётчика фото */
    dataset?: PersonaDatasetDto;
    onEdit: () => void;
}

export function PersonaModelCard({ model, dataset, onEdit }: Props) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const remove = useDeletePersonaModel(model.personaId);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    const problem = !model.baseModel.available
        ? t("pages.admin.personas.modelsTab.card.notReady.base")
        : !model.dataset
          ? t("pages.admin.personas.modelsTab.card.notReady.dataset")
          : (dataset?.imageCount ?? 0) < MIN_PHOTOS
            ? t("pages.admin.personas.modelsTab.card.notReady.photos", {
                  min: MIN_PHOTOS,
              })
            : null;

    const handleDelete = async () => {
        setAnchor(null);
        const ok = await confirm({
            title: `${t("pages.admin.personas.actions.delete")} «${model.name}»?`,
            description: t("pages.admin.personas.modelsTab.deleteWarning"),
        });
        if (ok) remove.mutate(model.id);
    };

    return (
        <>
            {confirmDialog}
            <Box
                sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    overflow: "hidden",
                    opacity: remove.isPending ? 0.5 : 1,
                    transition: "box-shadow 0.2s, opacity 0.2s",
                    "&:hover": { boxShadow: 2 },
                }}
            >
                {/* Шапка */}
                <Box
                    display="flex"
                    alignItems="flex-start"
                    gap={1.5}
                    p={2}
                    pb={1.5}
                >
                    <Box
                        sx={(theme) => ({
                            width: 44,
                            height: 44,
                            borderRadius: 2,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            color: "primary.main",
                            bgcolor: alpha(theme.palette.primary.main, 0.1),
                        })}
                    >
                        {PURPOSE_ICON[model.purpose]}
                    </Box>
                    <Box flex={1} minWidth={0}>
                        <StyledTypography
                            variant="subtitle1"
                            fontWeight={700}
                            noWrap
                            title={model.name}
                        >
                            {model.name}
                        </StyledTypography>
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                        >
                            {t(
                                `pages.admin.personas.modelsTab.purpose.${model.purpose}`,
                            )}
                        </StyledTypography>
                    </Box>
                    <StyledIconButton
                        size="small"
                        onClick={(e) => setAnchor(e.currentTarget)}
                    >
                        <MoreVertIcon fontSize="small" />
                    </StyledIconButton>
                    <StyledMenu
                        anchorEl={anchor}
                        open={!!anchor}
                        onClose={() => setAnchor(null)}
                        anchorOrigin={{
                            vertical: "bottom",
                            horizontal: "right",
                        }}
                        transformOrigin={{
                            vertical: "top",
                            horizontal: "right",
                        }}
                    >
                        <StyledMenuItem
                            onClick={() => {
                                setAnchor(null);
                                onEdit();
                            }}
                        >
                            <ListItemIcon>
                                <EditOutlinedIcon fontSize="small" />
                            </ListItemIcon>
                            {t("common.update")}
                        </StyledMenuItem>
                        <StyledMenuItem
                            onClick={handleDelete}
                            sx={{ color: "error.main" }}
                        >
                            <ListItemIcon sx={{ color: "inherit" }}>
                                <DeleteOutlineIcon fontSize="small" />
                            </ListItemIcon>
                            {t("pages.admin.personas.actions.delete")}
                        </StyledMenuItem>
                    </StyledMenu>
                </Box>

                <Box
                    px={2}
                    pb={2}
                    display="flex"
                    flexDirection="column"
                    gap={1.25}
                    flex={1}
                >
                    {model.note && (
                        <StyledTypography
                            variant="body2"
                            color="text.secondary"
                        >
                            {model.note}
                        </StyledTypography>
                    )}

                    {/* Триггер-слово — его пишут в промпте, чтобы появилась персона */}
                    {model.triggerWord && (
                        <Box display="flex" alignItems="center" gap={1}>
                            <SellOutlinedIcon
                                sx={{ fontSize: 18, color: "text.secondary" }}
                            />
                            <Box
                                component="code"
                                sx={(theme) => ({
                                    px: 0.75,
                                    py: 0.25,
                                    borderRadius: 1,
                                    fontSize: 13,
                                    fontFamily: "monospace",
                                    bgcolor: alpha(
                                        theme.palette.primary.main,
                                        0.08,
                                    ),
                                    color: "primary.main",
                                })}
                            >
                                {model.triggerWord}
                            </Box>
                            <CopyToClipboard
                                value={model.triggerWord}
                                successMessage={t(
                                    "pages.admin.personas.modelsTab.card.copied",
                                )}
                            />
                        </Box>
                    )}

                    {/* Базовая модель */}
                    <Box
                        display="flex"
                        alignItems="center"
                        gap={1}
                        flexWrap="wrap"
                    >
                        <HubOutlinedIcon
                            sx={{ fontSize: 18, color: "text.secondary" }}
                        />
                        <StyledTypography variant="body2" fontWeight={600}>
                            {model.baseModel.name}
                        </StyledTypography>
                        {!model.baseModel.available && (
                            <StyledTooltip
                                title={t(
                                    "pages.admin.personas.modelsTab.card.unavailableHint",
                                )}
                                placement="top"
                            >
                                <StyledChip
                                    size="small"
                                    color="error"
                                    variant="outlined"
                                    label={t(
                                        "pages.admin.personas.modelsTab.card.unavailable",
                                    )}
                                />
                            </StyledTooltip>
                        )}
                    </Box>

                    {/* Набор */}
                    <Box
                        display="flex"
                        alignItems="center"
                        gap={1}
                        minWidth={0}
                    >
                        <PhotoLibraryOutlinedIcon
                            sx={{ fontSize: 18, color: "text.secondary" }}
                        />
                        {model.dataset ? (
                            <Box
                                component={Link}
                                href={`${personaTabHref(model.personaId, "photos")}?set=${model.dataset.id}`}
                                sx={{
                                    typography: "body2",
                                    color: "primary.main",
                                    textDecoration: "none",
                                    "&:hover": { textDecoration: "underline" },
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {t(
                                    "pages.admin.personas.modelsTab.card.photos",
                                    {
                                        name: model.dataset.name,
                                        count: dataset?.imageCount ?? 0,
                                    },
                                )}
                            </Box>
                        ) : (
                            <StyledTypography
                                variant="body2"
                                color="warning.main"
                            >
                                {t(
                                    "pages.admin.personas.modelsTab.card.noDataset",
                                )}
                            </StyledTypography>
                        )}
                    </Box>
                </Box>

                <StyledDivider />

                {/* Готовность и обучение */}
                <Box
                    display="flex"
                    alignItems="center"
                    gap={1}
                    px={2}
                    py={1.25}
                >
                    <Box
                        display="flex"
                        alignItems="center"
                        gap={0.5}
                        flex={1}
                        minWidth={0}
                        color={problem ? "warning.main" : "success.main"}
                    >
                        {problem ? (
                            <ErrorOutlineIcon sx={{ fontSize: 18 }} />
                        ) : (
                            <CheckCircleOutlineIcon sx={{ fontSize: 18 }} />
                        )}
                        <StyledTypography
                            variant="caption"
                            fontWeight={600}
                            color="inherit"
                            noWrap
                        >
                            {problem ??
                                t("pages.admin.personas.modelsTab.card.ready")}
                        </StyledTypography>
                    </Box>
                    <StyledTooltip
                        title={t(
                            "pages.admin.personas.modelsTab.card.trainSoon",
                        )}
                        placement="top"
                    >
                        <span>
                            <StyledButton
                                size="small"
                                variant="contained"
                                startIcon={<ModelTrainingIcon />}
                                disabled
                            >
                                {t("pages.admin.personas.modelsTab.card.train")}
                            </StyledButton>
                        </span>
                    </StyledTooltip>
                </Box>
            </Box>
        </>
    );
}
