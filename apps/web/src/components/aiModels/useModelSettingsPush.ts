"use client";

import { useRouter } from "@/i18n/navigation";
import { useAdminAuth } from "@/components/wrappers/auth/AdminAuthProvider";

/**
 * Переход «Открыть настройки модели» для showModelSettingsError: только SUPERADMIN
 * (страница модели — «по умолчанию», замки, версии весов). Остальным — null (только текст)
 */
export function useModelSettingsPush(): ((href: string) => void) | null {
    const router = useRouter();
    const { admin } = useAdminAuth();
    return admin?.role === "SUPERADMIN" ? router.push : null;
}
