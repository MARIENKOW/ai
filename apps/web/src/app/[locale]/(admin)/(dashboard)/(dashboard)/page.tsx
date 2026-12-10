import { NAV_GROUPS } from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/nav.config";
import AuthErrorElement from "@/components/feedback/error/AuthErrorElement";
import MobileNavigation from "@/components/layout/navigation/MobileNavigation";
import { DesktopHomeRedirect } from "@/components/layout/DesktopHomeRedirect";
import { getAdminAuth } from "@/utils/cache/admin.cache.me";
import { Box } from "@mui/material";

export default async function AdminHome() {
    const { admin } = await getAdminAuth();
    return (
        <>
            {/* Компьютер — сразу «Персоны» (главной в сайдбаре нет); телефон — меню разделов.
                Позже здесь будет отдельный инструмент генерации */}
            <DesktopHomeRedirect />

            <Box
                flex={1}
                flexDirection={"column"}
                sx={{ display: { xs: "flex", md: "none" } }}
            >
                {admin ? (
                    <MobileNavigation config={NAV_GROUPS(admin.role)} />
                ) : (
                    <AuthErrorElement />
                )}
            </Box>
        </>
    );
}
