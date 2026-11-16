"use client";

import { Box, Slide } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CloseIcon from "@mui/icons-material/Close";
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
}: {
    count: number;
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
