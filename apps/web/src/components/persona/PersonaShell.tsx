"use client";

import { Box } from "@mui/material";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useTranslations } from "next-intl";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { useRouter } from "@/i18n/navigation";
import LoadingElement from "@/components/feedback/LoadingElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { PersonaHeader } from "@/components/persona/PersonaHeader";
import { PersonaTabs } from "@/components/persona/PersonaTabs";
import { PersonaProvider } from "@/components/persona/PersonaContext";
import { usePersona } from "@/hooks/tanstack/usePersonas";

/**
 * Общая часть страницы персоны: шапка + вкладки. Содержимое вкладки (children)
 * получает персону из контекста — без повторных запросов.
 */
export function PersonaShell({
    id,
    children,
}: {
    id: string;
    children: React.ReactNode;
}) {
    const t = useTranslations();
    const router = useRouter();
    const { data: persona, error } = usePersona(id);

    if (!persona && error) {
        // 404 — нет такой или чужая (API не различает намеренно)
        return (
            <Box
                flex={1}
                py={10}
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                gap={1.5}
                textAlign="center"
            >
                <PersonOffOutlinedIcon
                    sx={{ fontSize: 56, color: "text.disabled" }}
                />
                <StyledTypography variant="h6" fontWeight={700}>
                    {t("pages.admin.personas.page.notFound")}
                </StyledTypography>
                <StyledButton
                    onClick={() =>
                        router.push(FULL_PATH_ROUTE.admin.personas.path)
                    }
                    variant="outlined"
                    startIcon={<ArrowBackIcon />}
                >
                    {t("pages.admin.personas.page.backToList")}
                </StyledButton>
            </Box>
        );
    }

    if (!persona) return <LoadingElement />;

    return (
        <PersonaProvider value={persona}>
            <Box display="flex" flexDirection="column" gap={2} flex={1}>
                <PersonaHeader persona={persona} />
                <PersonaTabs id={persona.id} />
                <Box flex={1} display="flex" flexDirection="column">
                    {children}
                </Box>
            </Box>
        </PersonaProvider>
    );
}
