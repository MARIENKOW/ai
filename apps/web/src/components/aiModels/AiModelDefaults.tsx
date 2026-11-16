"use client";

import { Box, FormControl, Grid, MenuItem } from "@mui/material";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { useTranslations } from "next-intl";
import {
    AI_CAPABILITIES,
    AiCapability,
    AiModelsOverviewDto,
} from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledSelect } from "@/components/ui/StyledSelect";
import { StyledInputLabel } from "@/components/ui/StyledInputLabel";
import { useSetDefaultAiModel } from "@/hooks/tanstack/useAiModels";

const NONE = "";

/** «По умолчанию» для каждого умения, которое есть хоть у одной модели реестра */
export function AiModelDefaults({
    overview,
}: {
    overview: AiModelsOverviewDto;
}) {
    const t = useTranslations();
    const { mutate, isPending } = useSetDefaultAiModel();

    const capabilities = AI_CAPABILITIES.filter((c) =>
        overview.models.some((m) => m.capabilities.includes(c)),
    );
    if (capabilities.length === 0) return null;

    const optionsFor = (c: AiCapability) =>
        overview.models.filter(
            (m) =>
                m.enabled &&
                m.status !== "unsupported" &&
                m.capabilities.includes(c),
        );

    return (
        <Box
            sx={{
                p: 2,
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
            }}
        >
            <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                <StarRoundedIcon sx={{ color: "primary.main" }} />
                <StyledTypography variant="subtitle1" fontWeight={700}>
                    {t("pages.admin.aiModels.defaults.title")}
                </StyledTypography>
            </Box>
            <StyledTypography variant="body2" color="text.secondary" mb={2}>
                {t("pages.admin.aiModels.defaults.hint")}
            </StyledTypography>

            <Grid container spacing={1.5} columns={{ xs: 1, sm: 2, lg: 4 }}>
                {capabilities.map((c) => {
                    const options = optionsFor(c);
                    const id = `ai-default-${c}`;
                    return (
                        <Grid size={1} key={c}>
                            <FormControl
                                fullWidth
                                size="small"
                                disabled={isPending}
                            >
                                <StyledInputLabel id={id}>
                                    {t(`pages.admin.aiModels.capability.${c}`)}
                                </StyledInputLabel>
                                <StyledSelect
                                    labelId={id}
                                    label={t(
                                        `pages.admin.aiModels.capability.${c}`,
                                    )}
                                    value={overview.defaults[c] ?? NONE}
                                    onChange={(e) =>
                                        mutate({
                                            capability: c,
                                            modelId:
                                                (e.target.value as string) ||
                                                null,
                                        })
                                    }
                                >
                                    <MenuItem value={NONE}>
                                        <em>
                                            {options.length
                                                ? t(
                                                      "pages.admin.aiModels.defaults.none",
                                                  )
                                                : t(
                                                      "pages.admin.aiModels.defaults.noModels",
                                                  )}
                                        </em>
                                    </MenuItem>
                                    {options.map((m) => (
                                        <MenuItem key={m.id} value={m.id}>
                                            {m.name}
                                        </MenuItem>
                                    ))}
                                </StyledSelect>
                            </FormControl>
                        </Grid>
                    );
                })}
            </Grid>
        </Box>
    );
}
