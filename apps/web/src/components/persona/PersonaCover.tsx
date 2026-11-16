"use client";

import { Box, SxProps, Theme } from "@mui/material";
import { PersonaDto } from "@myorg/shared/dto";

/** Пары цветов для заглушки — выбор стабильно зависит от имени */
const GRADIENTS = [
    ["#f97316", "#db2777"],
    ["#8b5cf6", "#3b82f6"],
    ["#06b6d4", "#10b981"],
    ["#f43f5e", "#a855f7"],
    ["#eab308", "#f97316"],
    ["#14b8a6", "#6366f1"],
] as const;

const hash = (s: string) =>
    [...s].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);

/**
 * Обложка персоны: аватар или градиент с первой буквой имени.
 * Квадратная по умолчанию; размер задаёт родитель через sx.
 */
export function PersonaCover({
    persona,
    sx,
    className,
    letterSize = "3rem",
}: {
    persona: Pick<PersonaDto, "name" | "avatar">;
    sx?: SxProps<Theme>;
    className?: string;
    letterSize?: string;
}) {
    const [from, to] = GRADIENTS[hash(persona.name) % GRADIENTS.length];
    const letter = persona.name.trim().charAt(0).toUpperCase() || "?";

    return (
        <Box
            className={className}
            sx={[
                {
                    position: "relative",
                    aspectRatio: "1 / 1",
                    overflow: "hidden",
                    display: "grid",
                    placeItems: "center",
                    background: `linear-gradient(135deg, ${from}, ${to})`,
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {persona.avatar ? (
                <Box
                    component="img"
                    src={persona.avatar.url}
                    alt={persona.name}
                    loading="lazy"
                    sx={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                    }}
                />
            ) : (
                <Box
                    component="span"
                    sx={{
                        color: "#fff",
                        fontSize: letterSize,
                        fontWeight: 800,
                        lineHeight: 1,
                        textShadow: "0 2px 12px rgba(0,0,0,0.25)",
                        userSelect: "none",
                    }}
                >
                    {letter}
                </Box>
            )}
        </Box>
    );
}
