"use client";

import { useState } from "react";
import { ListItemIcon } from "@mui/material";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";
import { useDatasetName } from "@/components/persona/photos/useDatasetName";

interface Props {
    /** Все наборы персоны; текущий скрывается */
    datasets: PersonaDatasetDto[];
    currentId: string;
    onMove: (to: PersonaDatasetDto) => void;
    loading?: boolean;
    size?: "small" | "medium";
    fullWidth?: boolean;
}

/** Кнопка «Переместить в…» со списком наборов и «Запасом» (замена перетаскиванию на телефоне) */
export function MoveToMenu({
    datasets,
    currentId,
    onMove,
    loading,
    size = "small",
    fullWidth,
}: Props) {
    const t = useTranslations();
    const nameOf = useDatasetName();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const targets = datasets.filter((d) => d.id !== currentId);

    return (
        <>
            <StyledButton
                size={size}
                variant="outlined"
                fullWidth={fullWidth}
                startIcon={<DriveFileMoveOutlinedIcon />}
                onClick={(e) => setAnchor(e.currentTarget)}
                disabled={targets.length === 0}
                loading={loading}
            >
                {t("pages.admin.personas.photos.move.to")}
            </StyledButton>
            <StyledMenu
                anchorEl={anchor}
                open={!!anchor}
                onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: "top", horizontal: "left" }}
                transformOrigin={{ vertical: "bottom", horizontal: "left" }}
            >
                {targets.map((d) => (
                    <StyledMenuItem
                        key={d.id}
                        onClick={() => {
                            setAnchor(null);
                            onMove(d);
                        }}
                    >
                        <ListItemIcon>
                            {d.kind === "RESERVE" ? (
                                <Inventory2OutlinedIcon fontSize="small" />
                            ) : (
                                <PhotoLibraryOutlinedIcon fontSize="small" />
                            )}
                        </ListItemIcon>
                        {nameOf(d)}
                    </StyledMenuItem>
                ))}
            </StyledMenu>
        </>
    );
}
