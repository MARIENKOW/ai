"use client";

import { Box } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslations } from "next-intl";
import { LoraTriggerDto } from "@myorg/shared/dto";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { copyText } from "@/utils/clipboard/copyText";
import { snackbarSuccess } from "@/utils/snackbar/snackbar.success";

/**
 * Триггер-слова LoRA: нажал на слово — скопировалось; ⓘ справа — заметка, что оно значит
 * (нет заметки — нет и ⓘ). Нет слов — ничего не показываем
 */
export function LoraTriggers({ triggers }: { triggers: LoraTriggerDto[] }) {
    const t = useTranslations();
    if (triggers.length === 0) return null;

    const copy = async (word: string) => {
        if (await copyText(word)) {
            snackbarSuccess(t("pages.admin.aiModels.loras.copied", { word }));
        }
    };

    return (
        <Box display="flex" flexWrap="wrap" gap={0.75}>
            {triggers.map((trigger, i) => (
                <Box
                    key={i}
                    display="inline-flex"
                    alignItems="center"
                    gap={0.25}
                >
                    <StyledChip
                        size="small"
                        variant="outlined"
                        label={trigger.word}
                        onClick={() => copy(trigger.word)}
                        sx={{ fontFamily: "monospace" }}
                    />
                    {trigger.note && (
                        <StyledTooltip title={trigger.note} placement="top">
                            <InfoOutlinedIcon
                                sx={{
                                    fontSize: 16,
                                    color: "text.secondary",
                                    cursor: "help",
                                }}
                            />
                        </StyledTooltip>
                    )}
                </Box>
            ))}
        </Box>
    );
}
