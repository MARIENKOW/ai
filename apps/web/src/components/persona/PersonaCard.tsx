"use client";

import { useState } from "react";
import { Box, ListItemIcon } from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import { useTranslations } from "next-intl";
import { PersonaDto } from "@myorg/shared/dto";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { Link } from "@/i18n/navigation";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { PersonaCover } from "@/components/persona/PersonaCover";
import { useConfirm } from "@/hooks/useConfirm";
import { useDeletePersona } from "@/hooks/tanstack/usePersonaMutations";

function Counter({ icon, label }: { icon: React.ReactNode; label: string }) {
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

export function PersonaCard({ persona }: { persona: PersonaDto }) {
    const t = useTranslations();
    const { confirm, confirmDialog } = useConfirm();
    const { mutate: remove, isPending } = useDeletePersona();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    const href = `${FULL_PATH_ROUTE.admin.personas.path}/${persona.id}`;

    const handleDelete = async () => {
        setAnchor(null);
        const ok = await confirm({
            title: `${t("pages.admin.personas.actions.delete")} «${persona.name}»?`,
            description: t("pages.admin.personas.deleteWarning"),
        });
        if (ok) remove(persona.id);
    };

    return (
        <>
            {confirmDialog}
            <Box
                sx={{
                    position: "relative",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    overflow: "hidden",
                    opacity: isPending ? 0.5 : 1,
                    transition: "box-shadow 0.2s, transform 0.2s, opacity 0.2s",
                    "&:hover": { boxShadow: 4, transform: "translateY(-2px)" },
                    "&:hover .persona-cover": { transform: "scale(1.04)" },
                }}
            >
                {/* Вся карточка — ссылка на персону; меню лежит поверх */}
                <Box
                    component={Link}
                    href={href}
                    aria-label={persona.name}
                    sx={{
                        color: "inherit",
                        textDecoration: "none",
                        display: "flex",
                        flexDirection: "column",
                        flex: 1,
                    }}
                >
                    <Box sx={{ overflow: "hidden" }}>
                        <PersonaCover
                            persona={persona}
                            className="persona-cover"
                            sx={{ transition: "transform 0.3s" }}
                        />
                    </Box>

                    <Box
                        p={1.5}
                        display="flex"
                        flexDirection="column"
                        gap={0.75}
                        flex={1}
                    >
                        <Box
                            display="flex"
                            alignItems="center"
                            gap={0.75}
                            minWidth={0}
                        >
                            <StyledTypography
                                variant="subtitle1"
                                fontWeight={700}
                                noWrap
                                title={persona.name}
                            >
                                {persona.name}
                            </StyledTypography>
                            {persona.isCopy && (
                                <StyledChip
                                    size="small"
                                    variant="outlined"
                                    label={t("pages.admin.personas.copy")}
                                    sx={{ height: 20, fontSize: 11 }}
                                />
                            )}
                        </Box>

                        <StyledTypography
                            variant="body2"
                            color={
                                persona.note
                                    ? "text.secondary"
                                    : "text.disabled"
                            }
                            sx={{
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                minHeight: "2.86em",
                            }}
                        >
                            {persona.note || t("pages.admin.personas.noNote")}
                        </StyledTypography>

                        <Box
                            display="flex"
                            flexWrap="wrap"
                            columnGap={1.5}
                            rowGap={0.5}
                            mt="auto"
                        >
                            <Counter
                                icon={<PhotoLibraryOutlinedIcon />}
                                label={t("pages.admin.personas.datasets", {
                                    count: persona.datasetCount,
                                })}
                            />
                            <Counter
                                icon={<AutoAwesomeOutlinedIcon />}
                                label={t("pages.admin.personas.models", {
                                    count: persona.modelCount,
                                })}
                            />
                        </Box>

                        {persona.owner && (
                            <Box
                                display="flex"
                                alignItems="center"
                                gap={0.5}
                                color="text.disabled"
                                minWidth={0}
                            >
                                <PersonOutlineIcon sx={{ fontSize: 14 }} />
                                <StyledTypography
                                    variant="caption"
                                    noWrap
                                    title={persona.owner.email}
                                >
                                    {persona.owner.email}
                                </StyledTypography>
                            </Box>
                        )}
                    </Box>
                </Box>

                <StyledTooltip
                    title={t("pages.admin.personas.actions.more")}
                    placement="top"
                >
                    <StyledIconButton
                        size="small"
                        onClick={(e) => setAnchor(e.currentTarget)}
                        sx={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                            bgcolor: "rgba(0,0,0,0.35)",
                            color: "#fff",
                            backdropFilter: "blur(4px)",
                            "&:hover": { bgcolor: "rgba(0,0,0,0.55)" },
                        }}
                    >
                        <MoreVertIcon fontSize="small" />
                    </StyledIconButton>
                </StyledTooltip>
                <StyledMenu
                    anchorEl={anchor}
                    open={!!anchor}
                    onClose={() => setAnchor(null)}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                    transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                    <StyledMenuItem
                        onClick={handleDelete}
                        sx={{ color: "error.main" }}
                    >
                        <ListItemIcon sx={{ color: "inherit" }}>
                            <DeleteOutlineIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.personas.actions.delete")}
                    </StyledMenuItem>
                </StyledMenu>
            </Box>
        </>
    );
}
