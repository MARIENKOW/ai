"use client";

import { Box, Switch } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import { useTranslations } from "next-intl";
import TuneIcon from "@mui/icons-material/Tune";
import { useRouter } from "@/i18n/navigation";
import { StyledButton } from "@/components/ui/StyledButton";
import { AiModelDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { AiModelStatusChip } from "@/components/aiModels/AiModelStatusChip";
import { AiModelWeights } from "@/components/aiModels/AiModelWeights";
import { useToggleAiModel } from "@/hooks/tanstack/useAiModels";

/**
 * Карточка модели. configureHref — кнопка «Настроить» (страница модели);
 * на самой странице модели её нет
 */
export function AiModelCard({
    model,
    configureHref,
}: {
    model: AiModelDto;
    configureHref?: string;
}) {
    const t = useTranslations();
    const router = useRouter();
    const { mutate, isPending } = useToggleAiModel();

    const toggle = (
        <Switch
            checked={model.enabled}
            disabled={isPending}
            onChange={(_, enabled) => mutate({ id: model.id, enabled })}
            slotProps={{ input: { "aria-label": model.name } }}
        />
    );

    return (
        <Box
            sx={(theme) => ({
                height: "100%",
                display: "flex",
                flexDirection: "column",
                borderRadius: 3,
                border: "1px solid",
                borderColor: model.enabled
                    ? alpha(theme.palette.primary.main, 0.5)
                    : "divider",
                bgcolor: "background.paper",
                overflow: "hidden",
                transition: "border-color 0.2s, box-shadow 0.2s",
                "&:hover": { boxShadow: 2 },
            })}
        >
            {/* Шапка: название, статус, переключатель */}
            <Box
                display="flex"
                alignItems="flex-start"
                gap={1.5}
                p={2}
                pb={1.5}
            >
                <Box flex={1} minWidth={0}>
                    <StyledTypography
                        variant="subtitle1"
                        fontWeight={700}
                        lineHeight={1.3}
                    >
                        {model.name}
                    </StyledTypography>
                    <Box mt={0.75}>
                        <AiModelStatusChip connected={model.connected} />
                    </Box>
                </Box>
                {toggle}
            </Box>

            <Box
                px={2}
                pb={2}
                display="flex"
                flexDirection="column"
                gap={1.5}
                flex={1}
            >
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
                                alignItems="flex-start"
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

                <Box display="flex" flexWrap="wrap" gap={0.75}>
                    {model.capabilities.map((c) => {
                        const isDefault = model.defaultFor.includes(c);
                        // Модель подключена, но не для этого действия (например, обучение — позже)
                        const partial =
                            model.connected && !model.connectedFor.includes(c);
                        const chip = (
                            <StyledChip
                                key={c}
                                size="small"
                                label={t(
                                    `pages.admin.aiModels.capability.${c}`,
                                )}
                                icon={
                                    isDefault ? (
                                        <StarRoundedIcon />
                                    ) : partial ? (
                                        <LinkOffIcon />
                                    ) : undefined
                                }
                                color={isDefault ? "primary" : "default"}
                                variant={isDefault ? "filled" : "outlined"}
                                sx={
                                    partial
                                        ? {
                                              borderStyle: "dashed",
                                              opacity: 0.7,
                                          }
                                        : undefined
                                }
                            />
                        );
                        return partial ? (
                            <StyledTooltip
                                key={c}
                                title={t(
                                    "pages.admin.aiModels.status.capabilityNotConnected",
                                )}
                                placement="top"
                            >
                                {chip}
                            </StyledTooltip>
                        ) : (
                            chip
                        );
                    })}
                </Box>

                <AiModelWeights
                    weights={model.weights}
                    current={
                        model.connected
                            ? (model.defaultWeights ?? undefined)
                            : undefined
                    }
                />
            </Box>

            {/* Подвал: «Настроить» */}
            {configureHref && (
                <>
                    <StyledDivider />
                    <Box
                        display="flex"
                        flexWrap="wrap"
                        alignItems="center"
                        columnGap={2}
                        rowGap={0.5}
                        px={2}
                        py={1.25}
                    >
                        <StyledButton
                            size="small"
                            variant="outlined"
                            startIcon={<TuneIcon />}
                            onClick={() => router.push(configureHref)}
                            sx={{ ml: "auto" }}
                        >
                            {t("pages.admin.aiModels.page.configure")}
                        </StyledButton>
                    </Box>
                </>
            )}
        </Box>
    );
}
