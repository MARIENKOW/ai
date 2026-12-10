"use client";

import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import { AiCapability, AiModelDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { AiModelStatusChip } from "@/components/aiModels/AiModelStatusChip";

/** Строка в выпадающем списке моделей: название, статус, главное преимущество, ресурсы */
export function AiModelOption({
    model,
    capability,
}: {
    model: AiModelDto;
    /** Для какого действия список: «Подключена» считается для него */
    capability?: AiCapability;
}) {
    const connected = capability
        ? model.connectedFor.includes(capability)
        : model.connected;
    return (
        <Box
            display="flex"
            alignItems="flex-start"
            gap={1}
            width="100%"
            py={0.25}
        >
            <Box flex={1} minWidth={0}>
                <StyledTypography variant="body2" fontWeight={700} noWrap>
                    {model.name}
                </StyledTypography>
                {model.strengths[0] && (
                    <StyledTypography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        noWrap
                    >
                        {model.strengths[0]}
                    </StyledTypography>
                )}
            </Box>
            <AiModelStatusChip connected={connected} hint={false} />
        </Box>
    );
}

/** Карточка выбранной модели под полем: описание, все преимущества, пояснение под железо */
export function AiModelBrief({ model }: { model: AiModelDto }) {
    return (
        <Box
            sx={(theme) => ({
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",
                borderColor: alpha(theme.palette.primary.main, 0.3),
                bgcolor: alpha(theme.palette.primary.main, 0.04),
                display: "flex",
                flexDirection: "column",
                gap: 1,
            })}
        >
            <Box display="flex" alignItems="center" gap={1}>
                <StyledTypography variant="subtitle2" fontWeight={700} flex={1}>
                    {model.name}
                </StyledTypography>
            </Box>
            <StyledTypography variant="body2" color="text.secondary">
                {model.description}
            </StyledTypography>
            {model.strengths.length > 0 && (
                <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
                    {model.strengths.map((s) => (
                        <Box
                            component="li"
                            key={s}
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
                            <StyledTypography variant="body2">
                                {s}
                            </StyledTypography>
                        </Box>
                    ))}
                </Box>
            )}
        </Box>
    );
}
