"use client";

import { Box, Slide } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CloseIcon from "@mui/icons-material/Close";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import SubjectIcon from "@mui/icons-material/Subject";
import { AUGMENT_MAX_REFERENCES } from "@myorg/shared/form";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { useTranslations } from "next-intl";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";

/** Плавающая панель внизу, когда выбраны фото */
export function DatasetSelectionBar({
    count,
    onDelete,
    onClear,
    loading,
    moveMenu,
    onAugment,
    onCaption,
}: {
    count: number;
    /** «Подписать» выбранные фото */
    onCaption?: () => void;
    /** «Дополнить» по выбранным фото (1–AUGMENT_MAX_REFERENCES) */
    onAugment?: () => void;
    onDelete: () => void;
    onClear: () => void;
    loading?: boolean;
    /** Кнопка «Переместить в…» (MoveToMenu) */
    moveMenu?: React.ReactNode;
}) {
    const t = useTranslations();

    return (
        <Slide direction="up" in={count > 0} mountOnEnter unmountOnExit>
            <Box
                sx={{
                    position: "sticky",
                    bottom: 16,
                    zIndex: 5,
                    mx: "auto",
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    px: 2,
                    py: 1,
                    borderRadius: 4,
                    bgcolor: "background.paper",
                    border: "1px solid",
                    borderColor: "divider",
                    boxShadow: 6,
                    width: "fit-content",
                    maxWidth: "100%",
                    flexWrap: "wrap",
                    justifyContent: "center",
                }}
            >
                <StyledTypography variant="body2" fontWeight={700} noWrap>
                    {t("pages.admin.personas.photos.selection.selected", {
                        count,
                    })}
                </StyledTypography>
                {onAugment && (
                    <StyledTooltip
                        title={
                            count > AUGMENT_MAX_REFERENCES
                                ? t(
                                      "pages.admin.personas.photos.augment.tooMany",
                                      { max: AUGMENT_MAX_REFERENCES },
                                  )
                                : t(
                                      "pages.admin.personas.photos.augment.buttonHint",
                                  )
                        }
                    >
                        <span>
                            <StyledButton
                                size="small"
                                variant="contained"
                                startIcon={<AutoFixHighIcon />}
                                onClick={onAugment}
                                disabled={count > AUGMENT_MAX_REFERENCES}
                            >
                                {t(
                                    "pages.admin.personas.photos.augment.button",
                                )}
                            </StyledButton>
                        </span>
                    </StyledTooltip>
                )}
                {onCaption && (
                    <StyledButton
                        size="small"
                        variant="outlined"
                        color="secondary"
                        startIcon={<SubjectIcon />}
                        onClick={onCaption}
                    >
                        {t("pages.admin.personas.photos.captionRun.selected")}
                    </StyledButton>
                )}
                {moveMenu}
                <StyledButton
                    size="small"
                    color="error"
                    variant="contained"
                    startIcon={<DeleteOutlineIcon />}
                    onClick={onDelete}
                    loading={loading}
                >
                    {t("pages.admin.personas.photos.selection.delete")}
                </StyledButton>
                <StyledButton
                    size="small"
                    startIcon={<CloseIcon />}
                    onClick={onClear}
                >
                    {t("pages.admin.personas.photos.selection.clear")}
                </StyledButton>
            </Box>
        </Slide>
    );
}
