"use client";

import { ReactNode, useState } from "react";
import { Box } from "@mui/material";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { StyledList } from "@/components/ui/StyledList";
import { StyledIconButton } from "@/components/ui/StyledIconButton";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import SidebarLink from "@/components/layout/navigation/SidebarLink";
import { NavGroup } from "@/components/layout/navigation/types";
import {
    setSidebarCollapsed,
    useSidebarCollapsed,
} from "@/components/layout/navigation/sidebarCollapsed";
import { MessageKeyType } from "@myorg/shared/i18n";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";

/**
 * Ширина свёрнутой панели: отступ панели 8 + отступ пункта 16 + иконка 24 + 16 + 8.
 * Отступы те же, что в развёрнутой, — иконки не сдвигаются и оказываются ровно по центру
 */
const COLLAPSED_WIDTH = 72;
const DURATION = "0.25s";
const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

export default function Sidebar({
    config,
    label,
    minWidth = 250,
    hidePaths,
    collapsible = false,
    collapseIcon,
    storageKey = "ai.sidebarCollapsed",
}: {
    config: NavGroup[];
    label?: MessageKeyType;
    minWidth?: number;
    hidePaths?: {
        strict?: string[];
        safe?: string[];
    };
    /** Кнопка «свернуть до иконок» (нет — панель как обычно, без изменений) */
    collapsible?: boolean;
    /** Иконка кнопки (по умолчанию «меню со стрелкой»); в свёрнутой панели поворачивается */
    collapseIcon?: ReactNode;
    /** Где запомнить, свёрнута ли панель (у разных панелей — свой ключ) */
    storageKey?: string;
}) {
    const pathname = usePathname();
    const t = useTranslations();
    const collapsed = useSidebarCollapsed(storageKey) && collapsible;
    // Анимация — только после нажатия: при загрузке сохранённое состояние ставится сразу
    const [animate, setAnimate] = useState(false);
    const transition = (...props: string[]) =>
        animate
            ? props.map((p) => `${p} ${DURATION} ${EASE}`).join(", ")
            : "none";

    if (
        hidePaths?.strict?.includes(pathname) ||
        hidePaths?.safe?.some((prefix) => pathname.startsWith(prefix))
    )
        return null;

    const toggle = () => {
        setAnimate(true);
        setSidebarCollapsed(storageKey, !collapsed);
    };

    // Свёрнутая — текст гаснет и уходит из потока, иконки остаются
    const fade = collapsible
        ? {
              whiteSpace: "nowrap",
              opacity: collapsed ? 0 : 1,
              transition: transition("opacity"),
          }
        : {};

    return (
        <Box
            display={"inline-flex"}
            minWidth={collapsible ? 0 : minWidth}
            flexDirection={"column"}
            sx={{
                p: 1,
                ...(collapsible && {
                    width: collapsed ? COLLAPSED_WIDTH : minWidth,
                    flexShrink: 0,
                    overflow: "hidden",
                    transition: transition("width"),
                }),
            }}
        >
            {collapsible ? (
                // Кнопка — слева от заголовка (или одна сверху); центр иконки — на оси иконок пунктов
                <Box
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    pl={1}
                    mb={label ? 2 : 1}
                    mt={label ? 0.5 : 0}
                >
                    <StyledTooltip
                        title={t(
                            collapsed
                                ? "common.sidebar.expand"
                                : "common.sidebar.collapse",
                        )}
                        placement="right"
                    >
                        <StyledIconButton
                            onClick={toggle}
                            aria-label={t(
                                collapsed
                                    ? "common.sidebar.expand"
                                    : "common.sidebar.collapse",
                            )}
                            aria-expanded={!collapsed}
                            sx={{
                                p: 1,
                                flexShrink: 0,
                                color: "text.primary",
                            }}
                        >
                            <Box
                                component="span"
                                sx={{
                                    display: "flex",
                                    transform: collapsed
                                        ? "rotate(180deg)"
                                        : "none",
                                    transition: transition("transform"),
                                }}
                            >
                                {collapseIcon ?? <MenuOpenIcon />}
                            </Box>
                        </StyledIconButton>
                    </StyledTooltip>
                    {label && (
                        <StyledTypography
                            variant="h6"
                            sx={{ fontWeight: 700, ...fade }}
                        >
                            {t(label)}
                        </StyledTypography>
                    )}
                </Box>
            ) : (
                label && (
                    <StyledTypography
                        variant="h6"
                        sx={{ px: 1, mb: 2, mt: 1, fontWeight: 700 }}
                    >
                        {t(label)}
                    </StyledTypography>
                )
            )}

            <Box display={"flex"} flexDirection={"column"} gap={2}>
                {config.map((group, gi) => (
                    <Box key={gi}>
                        {group.label && (
                            <StyledTypography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                    px: 1,
                                    mb: 0.5,
                                    display: "block",
                                    fontWeight: 600,
                                    letterSpacing: "0.08em",
                                    textTransform: "uppercase",
                                    ...fade,
                                }}
                            >
                                {t(group.label)}
                            </StyledTypography>
                        )}

                        <StyledList dense disablePadding>
                            {group.items.map((item) => (
                                <SidebarLink
                                    key={item.label}
                                    item={item}
                                    collapse={
                                        collapsible
                                            ? {
                                                  collapsed,
                                                  transition:
                                                      transition("opacity"),
                                              }
                                            : undefined
                                    }
                                />
                            ))}
                        </StyledList>

                        {gi < config.length - 1 && (
                            <StyledDivider sx={{ mt: 1.5 }} />
                        )}
                    </Box>
                ))}
            </Box>
        </Box>
    );
}
