"use client";

import { useState } from "react";
import { Box, DialogContent, DialogTitle } from "@mui/material";
import BugReportOutlinedIcon from "@mui/icons-material/BugReportOutlined";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import { useTranslations } from "next-intl";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledButton } from "@/components/ui/StyledButton";
import { copyText } from "@/utils/clipboard/copyText";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

interface Props {
    errorData: Record<string, unknown> | null;
}

/**
 * «Жучок» рядом с текстом ошибки → окно с «сырой» ошибкой (JSON) и «Скопировать».
 * Перенесён из spam. Ничего не рисует, если подробностей нет.
 */
export function ErrorDataButton({ errorData }: Props) {
    const t = useTranslations();
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    if (!errorData) return null;

    const json = JSON.stringify(errorData, null, 2);

    const handleCopy = async () => {
        if (!(await copyText(json))) return;
        setCopied(true);
        snackbarSuccess(t("common.errorData.copied"));
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <>
            <StyledTooltip title={t("common.errorData.button")}>
                <StyledIconButton
                    size="small"
                    aria-label={t("common.errorData.button")}
                    onClick={(e) => {
                        e.stopPropagation();
                        setOpen(true);
                    }}
                    sx={{
                        p: 0.25,
                        color: "error.main",
                        opacity: 0.6,
                        "&:hover": { opacity: 1 },
                    }}
                >
                    <BugReportOutlinedIcon sx={{ fontSize: 16 }} />
                </StyledIconButton>
            </StyledTooltip>

            <StyledDialog
                open={open}
                onClose={() => setOpen(false)}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        py: 1.5,
                    }}
                >
                    <Box display="flex" alignItems="center" gap={1}>
                        <BugReportOutlinedIcon fontSize="small" color="error" />
                        {t("common.errorData.title")}
                    </Box>
                    <Box display="flex" alignItems="center" gap={0.5}>
                        <StyledButton
                            size="small"
                            color="inherit"
                            startIcon={
                                copied ? (
                                    <CheckIcon color="success" />
                                ) : (
                                    <ContentCopyIcon />
                                )
                            }
                            onClick={handleCopy}
                        >
                            {t("common.errorData.copy")}
                        </StyledButton>
                        <StyledIconButton
                            size="small"
                            onClick={() => setOpen(false)}
                        >
                            <CloseIcon fontSize="small" />
                        </StyledIconButton>
                    </Box>
                </DialogTitle>
                <DialogContent sx={{ pt: 0 }}>
                    <Box
                        component="pre"
                        sx={{
                            m: 0,
                            p: 1.5,
                            borderRadius: 1,
                            bgcolor: "action.hover",
                            fontSize: 12,
                            fontFamily: "monospace",
                            overflowX: "auto",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-all",
                        }}
                    >
                        {json}
                    </Box>
                </DialogContent>
            </StyledDialog>
        </>
    );
}
