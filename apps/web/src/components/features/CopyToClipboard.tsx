"use client";

import { InputAdornment } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";
import { copyText } from "@/utils/clipboard/copyText";
import { StyledOutlinedInput } from "@/components/ui/StyledOutlinedInput";
import { StyledIconButton } from "@/components/ui/StyledIconButton";

interface Props {
    value: string;
    successMessage: string;
    disabled?: boolean;
}

export function CopyToClipboard({ value, successMessage, disabled }: Props) {
    const [copied, setCopied] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const handleCopy = async () => {
        if (!value || disabled) return;

        if (!(await copyText(value))) return; // Copying genuinely failed — don't show success

        setCopied(true);
        snackbarSuccess(successMessage);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 2000);
    };

    return (
        <StyledOutlinedInput
            fullWidth
            size="small"
            readOnly
            value={value}
            disabled={disabled}
            onClick={handleCopy}
            sx={{
                cursor: disabled ? "default" : "pointer",
                fontSize: "0.75rem",
                pr: 0.5,
                "& input": { cursor: disabled ? "default" : "pointer" },
            }}
            endAdornment={
                <InputAdornment position="end">
                    <StyledIconButton
                        size="small"
                        edge="end"
                        disabled={disabled}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleCopy();
                        }}
                    >
                        {copied ? (
                            <CheckIcon fontSize="small" color="success" />
                        ) : (
                            <ContentCopyIcon fontSize="small" />
                        )}
                    </StyledIconButton>
                </InputAdornment>
            }
        />
    );
}
