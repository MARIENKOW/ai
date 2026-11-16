"use client";

import { useState } from "react";
import {
    Box,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    Switch,
    TextField,
} from "@mui/material";
import { useTranslations } from "next-intl";
import { StyledDialog } from "@/components/ui/StyledDialog";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { useRunDemoTask } from "@/hooks/tanstack/useTasks";

/** Запуск тестовой задачи «Демо» (только SUPERADMIN) */
export function TaskDemoDialog({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const t = useTranslations();
    const run = useRunDemoTask();
    const [duration, setDuration] = useState("20");
    const [fail, setFail] = useState(false);

    const seconds = Number(duration);
    const valid = Number.isInteger(seconds) && seconds >= 3 && seconds <= 300;

    return (
        <StyledDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle sx={{ pb: 1 }}>
                {t("pages.admin.tasks.demo.title")}
            </DialogTitle>
            <DialogContent sx={{ pt: "7px !important" }}>
                <Box display="flex" flexDirection="column" gap={2}>
                    <StyledTypography variant="body2" color="text.secondary">
                        {t("pages.admin.tasks.demo.hint")}
                    </StyledTypography>
                    <TextField
                        label={t("pages.admin.tasks.demo.duration")}
                        type="number"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        error={!valid}
                        helperText="3–300"
                        slotProps={{ htmlInput: { min: 3, max: 300 } }}
                        size="small"
                    />
                    <FormControlLabel
                        control={
                            <Switch
                                checked={fail}
                                onChange={(_, v) => setFail(v)}
                            />
                        }
                        label={t("pages.admin.tasks.demo.fail")}
                    />
                    <Box display="flex" gap={1}>
                        <StyledButton
                            fullWidth
                            variant="outlined"
                            onClick={onClose}
                        >
                            {t("common.cancel")}
                        </StyledButton>
                        <StyledButton
                            fullWidth
                            variant="contained"
                            disabled={!valid}
                            loading={run.isPending}
                            onClick={() =>
                                run.mutate(
                                    { durationSec: seconds, fail },
                                    { onSuccess: onClose },
                                )
                            }
                        >
                            {t("pages.admin.tasks.demo.run")}
                        </StyledButton>
                    </Box>
                </Box>
            </DialogContent>
        </StyledDialog>
    );
}
