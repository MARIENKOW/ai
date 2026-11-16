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
import { useRouter } from "@/i18n/navigation";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledChip } from "@/components/ui/StyledChip";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { PersonaCover } from "@/components/persona/PersonaCover";
import { useConfirm } from "@/hooks/useConfirm";
import { useDeletePersona } from "@/hooks/tanstack/usePersonaMutations";

export function PersonaHeader({ persona }: { persona: PersonaDto }) {
    const t = useTranslations();
    const router = useRouter();
    const { confirm, confirmDialog } = useConfirm();
    const { mutate: remove, isPending } = useDeletePersona();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    const handleDelete = async () => {
        setAnchor(null);
        const ok = await confirm({
            title: `${t("pages.admin.personas.actions.delete")} «${persona.name}»?`,
            description: t("pages.admin.personas.deleteWarning"),
        });
        if (!ok) return;
        remove(persona.id, {
            onSuccess: () => router.push(FULL_PATH_ROUTE.admin.personas.path),
        });
    };

    return (
        <>
            {confirmDialog}
            <Box display="flex" alignItems="center" gap={2}>
                <PersonaCover
                    persona={persona}
                    letterSize="1.75rem"
                    sx={{
                        width: { xs: 56, sm: 72 },
                        borderRadius: "50%",
                        flexShrink: 0,
                        boxShadow: 2,
                    }}
                />

                <Box flex={1} minWidth={0}>
                    <Box
                        display="flex"
                        alignItems="center"
                        gap={1}
                        minWidth={0}
                    >
                        <StyledTypography
                            variant="h5"
                            fontWeight={800}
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
                            />
                        )}
                    </Box>
                    <Box display="flex" flexWrap="wrap" gap={0.75} mt={0.75}>
                        <StyledChip
                            size="small"
                            icon={<PhotoLibraryOutlinedIcon />}
                            label={t("pages.admin.personas.datasets", {
                                count: persona.datasetCount,
                            })}
                        />
                        <StyledChip
                            size="small"
                            icon={<AutoAwesomeOutlinedIcon />}
                            label={t("pages.admin.personas.models", {
                                count: persona.modelCount,
                            })}
                        />
                        {persona.owner && (
                            <StyledChip
                                size="small"
                                variant="outlined"
                                icon={<PersonOutlineIcon />}
                                label={persona.owner.email}
                            />
                        )}
                    </Box>
                </Box>

                <StyledTooltip
                    title={t("pages.admin.personas.actions.more")}
                    placement="top"
                >
                    <span>
                        <StyledIconButton
                            onClick={(e) => setAnchor(e.currentTarget)}
                            loading={isPending}
                        >
                            <MoreVertIcon />
                        </StyledIconButton>
                    </span>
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
