"use client";

import { Tab, Tabs } from "@mui/material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { useTranslations } from "next-intl";
import { FULL_PATH_ROUTE, ROUTE } from "@myorg/shared/route";
import { Link, usePathname } from "@/i18n/navigation";

const { photos, models } = ROUTE.admin.personas;

/** Ссылки вкладок персоны: каждая вкладка — отдельный URL */
export function personaTabHref(
    id: string,
    tab: "overview" | "photos" | "models" = "overview",
) {
    const base = `${FULL_PATH_ROUTE.admin.personas.path}/${id}`;
    if (tab === "photos") return `${base}/${photos.path}`;
    if (tab === "models") return `${base}/${models.path}`;
    return base;
}

export function PersonaTabs({ id }: { id: string }) {
    const t = useTranslations();
    const pathname = usePathname();

    const current = pathname.endsWith(`/${photos.path}`)
        ? "photos"
        : pathname.endsWith(`/${models.path}`)
          ? "models"
          : "overview";

    const tabs = [
        { value: "overview", icon: <DashboardOutlinedIcon /> },
        { value: "photos", icon: <PhotoLibraryOutlinedIcon /> },
        { value: "models", icon: <AutoAwesomeOutlinedIcon /> },
    ] as const;

    return (
        <Tabs
            value={current}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{
                minHeight: 44,
                borderBottom: "1px solid",
                borderColor: "divider",
                "& .MuiTab-root": {
                    minHeight: 44,
                    textTransform: "none",
                    fontWeight: 600,
                },
            }}
        >
            {tabs.map(({ value, icon }) => (
                <Tab
                    key={value}
                    value={value}
                    icon={icon}
                    iconPosition="start"
                    label={t(`pages.admin.personas.page.tabs.${value}`)}
                    component={Link}
                    href={personaTabHref(id, value)}
                    scroll={false}
                />
            ))}
        </Tabs>
    );
}
