"use client";

import { Box } from "@mui/material";
import ConstructionOutlinedIcon from "@mui/icons-material/ConstructionOutlined";
import { useTranslations } from "next-intl";
import { StyledTypography } from "@/components/ui/StyledTypography";

/** Временная заглушка вкладки (Фото — 5d, Модели — 5e) */
export function PersonaSoon() {
    const t = useTranslations();
    return (
        <Box
            flex={1}
            py={8}
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            gap={1}
            color="text.disabled"
        >
            <ConstructionOutlinedIcon sx={{ fontSize: 48 }} />
            <StyledTypography variant="body1">
                {t("pages.admin.personas.page.soon")}
            </StyledTypography>
        </Box>
    );
}
