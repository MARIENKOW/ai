"use client";

import { useState } from "react";
import { Box } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledPopover } from "@/components/ui/StyledPopover";
import { StyledTypography } from "@/components/ui/StyledTypography";

/** Иконка ⓘ: по нажатию — попап с пояснением (заголовок + текст) */
export function InfoPopover({
    title,
    text,
    label,
}: {
    title?: string;
    text: string;
    /** Подпись для экранного диктора */
    label?: string;
}) {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
        <>
            <StyledIconButton
                size="small"
                aria-label={label ?? title}
                onClick={(e) => setAnchor(e.currentTarget)}
                sx={{ color: "text.secondary", p: 0.25 }}
            >
                <InfoOutlinedIcon sx={{ fontSize: 18 }} />
            </StyledIconButton>
            <StyledPopover
                open={!!anchor}
                anchorEl={anchor}
                onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                slotProps={{
                    paper: { sx: { maxWidth: 380, p: 2, borderRadius: 2 } },
                }}
            >
                <Box display="flex" flexDirection="column" gap={0.75}>
                    {title && (
                        <StyledTypography variant="subtitle2" fontWeight={700}>
                            {title}
                        </StyledTypography>
                    )}
                    <StyledTypography
                        variant="body2"
                        color="text.secondary"
                        sx={{ whiteSpace: "pre-line" }}
                    >
                        {text}
                    </StyledTypography>
                </Box>
            </StyledPopover>
        </>
    );
}
