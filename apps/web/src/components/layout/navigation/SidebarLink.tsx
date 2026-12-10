"use client";

import { NavItem } from "@/components/layout/navigation/types";
import { StyledListItemButton } from "@/components/ui/StyledListItemButton";
import { StyledListItemIcon } from "@/components/ui/StyledListItemIcon";
import { StyledListItemText } from "@/components/ui/StyledListItemText";
import { StyledTooltip } from "@/components/ui/StyledTooltip";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function SidebarLink({
    item,
    collapse,
}: {
    item: NavItem;
    /**
     * Панель сворачивается до иконок (нет — обычный пункт, как всегда):
     * в свёрнутой текст гаснет, название — подсказкой у иконки
     */
    collapse?: { collapsed: boolean; transition: string };
}) {
    const pathname = usePathname();
    const isActive =
        item.activeLink?.strict?.includes(pathname) ||
        item.activeLink?.safe?.some((prefix) => pathname.startsWith(prefix));
    const t = useTranslations();
    const link = (
        <Link href={item.href}>
            <StyledListItemButton
                key={item.label}
                selected={isActive}
                sx={{
                    borderRadius: 2,
                    mb: 0.5,
                }}
            >
                <StyledListItemIcon
                    sx={{
                        minWidth: 36,
                        color: "text.secondary",
                    }}
                >
                    {item.icon}
                </StyledListItemIcon>
                <StyledListItemText
                    primary={t(item.label)}
                    sx={
                        collapse && {
                            whiteSpace: "nowrap",
                            opacity: collapse.collapsed ? 0 : 1,
                            transition: collapse.transition,
                        }
                    }
                />
            </StyledListItemButton>
        </Link>
    );
    if (!collapse) return link;
    // Подсказка есть всегда (без перемонтирования — иначе текст не гас бы плавно), видна в свёрнутой
    return (
        <StyledTooltip
            title={t(item.label)}
            placement="right"
            disableHoverListener={!collapse.collapsed}
            disableFocusListener={!collapse.collapsed}
            disableTouchListener={!collapse.collapsed}
        >
            {link}
        </StyledTooltip>
    );
}
