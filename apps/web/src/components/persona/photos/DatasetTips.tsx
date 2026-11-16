"use client";

import { useState } from "react";
import { Box, Collapse } from "@mui/material";
import TipsAndUpdatesOutlinedIcon from "@mui/icons-material/TipsAndUpdatesOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import CheckIcon from "@mui/icons-material/Check";
import { useTranslations } from "next-intl";
import { StyledTypography } from "@/components/ui/StyledTypography";

const TIPS = ["tip1", "tip2", "tip3", "tip4", "tip5"] as const;

/** Сворачиваемая подсказка «Как собрать хороший набор» */
export function DatasetTips({
    defaultOpen = false,
}: {
    defaultOpen?: boolean;
}) {
    const t = useTranslations();
    const [open, setOpen] = useState(defaultOpen);

    return (
        <Box
            sx={{
                borderRadius: 2,
                border: "1px solid",
                borderColor: "divider",
                overflow: "hidden",
            }}
        >
            <Box
                component="button"
                type="button"
                onClick={() => setOpen((v) => !v)}
                sx={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    px: 1.5,
                    py: 1,
                    border: 0,
                    bgcolor: "transparent",
                    color: "text.primary",
                    cursor: "pointer",
                    "&:hover": { bgcolor: "action.hover" },
                }}
            >
                <TipsAndUpdatesOutlinedIcon
                    sx={{ fontSize: 18, color: "warning.main" }}
                />
                <StyledTypography
                    variant="body2"
                    fontWeight={600}
                    flex={1}
                    textAlign="left"
                >
                    {t("pages.admin.personas.photos.tips.title")}
                </StyledTypography>
                <ExpandMoreIcon
                    sx={{
                        fontSize: 20,
                        transition: "transform 0.2s",
                        transform: open ? "rotate(180deg)" : "none",
                    }}
                />
            </Box>
            <Collapse in={open}>
                <Box
                    component="ul"
                    sx={{ m: 0, px: 1.5, pb: 1.5, pt: 0.5, listStyle: "none" }}
                >
                    {TIPS.map((tip) => (
                        <Box
                            component="li"
                            key={tip}
                            display="flex"
                            gap={0.75}
                            py={0.25}
                        >
                            <CheckIcon
                                sx={{
                                    fontSize: 16,
                                    mt: "2px",
                                    color: "success.main",
                                }}
                            />
                            <StyledTypography
                                variant="body2"
                                color="text.secondary"
                            >
                                {t(`pages.admin.personas.photos.tips.${tip}`)}
                            </StyledTypography>
                        </Box>
                    ))}
                </Box>
            </Collapse>
        </Box>
    );
}
