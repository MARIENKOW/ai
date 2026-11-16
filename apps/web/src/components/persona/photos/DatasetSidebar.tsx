"use client";

import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import PhotoOutlinedIcon from "@mui/icons-material/PhotoOutlined";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";

interface Props {
    datasets: PersonaDatasetDto[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    onCreate: () => void;
    creating?: boolean;
}

/** Список наборов: колонка на компьютере, горизонтальная лента на телефоне */
export function DatasetSidebar({
    datasets,
    selectedId,
    onSelect,
    onCreate,
    creating,
}: Props) {
    const t = useTranslations();

    return (
        <Box display="flex" flexDirection="column" gap={1}>
            <StyledTypography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ px: 0.5, display: { xs: "none", md: "block" } }}
            >
                {t("pages.admin.personas.photos.sets")}
            </StyledTypography>

            <Box
                sx={{
                    display: "flex",
                    flexDirection: { xs: "row", md: "column" },
                    gap: 0.75,
                    overflowX: { xs: "auto", md: "visible" },
                    pb: { xs: 0.5, md: 0 },
                }}
            >
                {datasets.map((d) => {
                    const active = d.id === selectedId;
                    return (
                        <Box
                            key={d.id}
                            component="button"
                            type="button"
                            onClick={() => onSelect(d.id)}
                            sx={(theme) => ({
                                flexShrink: 0,
                                display: "flex",
                                alignItems: "center",
                                gap: 1.25,
                                p: 0.75,
                                pr: 1.5,
                                minWidth: { xs: 180, md: 0 },
                                borderRadius: 2,
                                border: "1px solid",
                                borderColor: active
                                    ? "primary.main"
                                    : "divider",
                                bgcolor: active
                                    ? alpha(theme.palette.primary.main, 0.08)
                                    : "background.paper",
                                color: "text.primary",
                                textAlign: "left",
                                cursor: "pointer",
                                transition: "all 0.15s",
                                "&:hover": { borderColor: "primary.main" },
                            })}
                        >
                            <Box
                                sx={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 1.5,
                                    overflow: "hidden",
                                    flexShrink: 0,
                                    bgcolor: "action.hover",
                                    display: "grid",
                                    placeItems: "center",
                                    color: "text.disabled",
                                }}
                            >
                                {d.cover ? (
                                    <Box
                                        component="img"
                                        src={d.cover.url}
                                        alt=""
                                        sx={{
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                        }}
                                    />
                                ) : (
                                    <PhotoOutlinedIcon fontSize="small" />
                                )}
                            </Box>
                            <Box minWidth={0}>
                                <StyledTypography
                                    variant="body2"
                                    fontWeight={700}
                                    noWrap
                                >
                                    {d.name}
                                </StyledTypography>
                                <StyledTypography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {t(
                                        "pages.admin.personas.photos.photosCount",
                                        {
                                            count: d.imageCount,
                                        },
                                    )}
                                </StyledTypography>
                            </Box>
                        </Box>
                    );
                })}

                <StyledButton
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={onCreate}
                    loading={creating}
                    sx={{
                        flexShrink: 0,
                        borderStyle: "dashed",
                        whiteSpace: "nowrap",
                    }}
                >
                    {t("pages.admin.personas.photos.newSet")}
                </StyledButton>
            </Box>
        </Box>
    );
}
