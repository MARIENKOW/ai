"use client";

import { Box, Switch } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import MemoryIcon from "@mui/icons-material/Memory";
import StorageIcon from "@mui/icons-material/Storage";
import SpeedIcon from "@mui/icons-material/Speed";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { useTranslations } from "next-intl";
import { AiModelDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { AiModelStatusChip } from "@/components/aiModels/AiModelStatusChip";
import { useToggleAiModel } from "@/hooks/tanstack/useAiModels";

function Resource({ icon, label }: { icon: React.ReactNode; label: string }) {
    return (
        <Box
            display="flex"
            alignItems="center"
            gap={0.5}
            color="text.secondary"
            sx={{ "& svg": { fontSize: 16 } }}
        >
            {icon}
            <StyledTypography variant="caption">{label}</StyledTypography>
        </Box>
    );
}

export function AiModelCard({ model }: { model: AiModelDto }) {
    const t = useTranslations();
    const { mutate, isPending } = useToggleAiModel();

    const unsupported = model.status === "unsupported";
    const { vramGb, diskGb, speed, note } = model.resources;

    const toggle = (
        <Switch
            checked={model.enabled}
            disabled={unsupported || isPending}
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
                sx={{ opacity: unsupported ? 0.6 : 1 }}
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
                        <AiModelStatusChip status={model.status} />
                    </Box>
                </Box>
                {unsupported ? (
                    <StyledTooltip
                        title={t("pages.admin.aiModels.status.unsupportedHint")}
                        placement="top"
                    >
                        <span>{toggle}</span>
                    </StyledTooltip>
                ) : (
                    toggle
                )}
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
                    {model.capabilities.map((c) => (
                        <StyledChip
                            key={c}
                            size="small"
                            label={t(`pages.admin.aiModels.capability.${c}`)}
                            icon={
                                model.defaultFor.includes(c) ? (
                                    <StarRoundedIcon />
                                ) : undefined
                            }
                            color={
                                model.defaultFor.includes(c)
                                    ? "primary"
                                    : "default"
                            }
                            variant={
                                model.defaultFor.includes(c)
                                    ? "filled"
                                    : "outlined"
                            }
                        />
                    ))}
                </Box>

                {note && (
                    <Box
                        display="flex"
                        gap={0.75}
                        alignItems="flex-start"
                        color="text.secondary"
                    >
                        <InfoOutlinedIcon sx={{ fontSize: 16, mt: "2px" }} />
                        <StyledTypography variant="caption">
                            {note}
                        </StyledTypography>
                    </Box>
                )}
            </Box>

            {/* Подвал: ресурсы и лицензия */}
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
                {vramGb !== null && (
                    <Resource
                        icon={<MemoryIcon />}
                        label={t("pages.admin.aiModels.resources.vram", {
                            value: vramGb,
                        })}
                    />
                )}
                {diskGb !== null && (
                    <Resource
                        icon={<StorageIcon />}
                        label={t("pages.admin.aiModels.resources.disk", {
                            value: diskGb,
                        })}
                    />
                )}
                {speed && (
                    <Resource
                        icon={<SpeedIcon />}
                        label={t(`pages.admin.aiModels.speed.${speed}`)}
                    />
                )}
                {model.license && (
                    <StyledTypography
                        variant="caption"
                        color="text.disabled"
                        sx={{ ml: "auto" }}
                    >
                        {t("pages.admin.aiModels.license", {
                            license: model.license,
                        })}
                    </StyledTypography>
                )}
            </Box>
        </Box>
    );
}
