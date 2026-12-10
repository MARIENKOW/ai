"use client";

import { useState } from "react";
import { Divider, ListItemIcon } from "@mui/material";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import FolderSharedOutlinedIcon from "@mui/icons-material/FolderSharedOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import { useTranslations } from "next-intl";
import { PersonaDatasetDto } from "@myorg/shared/dto";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledMenu } from "@/components/ui/StyledMenu";
import { StyledMenuItem } from "@/components/ui/StyledMenuItem";

interface Props {
    /** Наборы персоны; текущий (currentId) скрывается */
    datasets: PersonaDatasetDto[];
    currentId?: string;
    onMove: (to: PersonaDatasetDto) => void;
    /** «Общая папка» первым пунктом (нет — фото уже в ней) */
    onMoveToShared?: () => void;
    loading?: boolean;
    size?: "small" | "medium";
    fullWidth?: boolean;
}

/** Кнопка «Переместить в…»: общая папка и наборы персоны (замена перетаскиванию на телефоне) */
export function MoveToMenu({
    datasets,
    currentId,
    onMove,
    onMoveToShared,
    loading,
    size = "small",
    fullWidth,
}: Props) {
    const t = useTranslations();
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
                disabled={targets.length === 0 && !onMoveToShared}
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
                {onMoveToShared && (
                    <StyledMenuItem
                        onClick={() => {
                            setAnchor(null);
                            onMoveToShared();
                        }}
                    >
                        <ListItemIcon>
                            <FolderSharedOutlinedIcon fontSize="small" />
                        </ListItemIcon>
                        {t("pages.admin.personas.sharedPhotos.title")}
                    </StyledMenuItem>
                )}
                {onMoveToShared && targets.length > 0 && <Divider />}
                {targets.map((d) => (
                    <StyledMenuItem
                        key={d.id}
                        onClick={() => {
                            setAnchor(null);
                            onMove(d);
                        }}
                    >
                        <ListItemIcon>
                            <PhotoLibraryOutlinedIcon fontSize="small" />
                        </ListItemIcon>
                        {d.name}
                    </StyledMenuItem>
                ))}
            </StyledMenu>
        </>
    );
}
