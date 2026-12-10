"use client";

import { useEffect } from "react";
import { useMediaQuery, useTheme } from "@mui/material";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { useRouter } from "@/i18n/navigation";

/**
 * Главная админки на компьютере не нужна (в сайдбаре её нет) — сразу «Персоны».
 * На телефоне главная остаётся: там меню разделов (сайдбара нет).
 */
export function DesktopHomeRedirect() {
    const theme = useTheme();
    const desktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });
    const router = useRouter();

    useEffect(() => {
        if (desktop) router.replace(FULL_PATH_ROUTE.admin.personas.path);
    }, [desktop, router]);

    return null;
}
