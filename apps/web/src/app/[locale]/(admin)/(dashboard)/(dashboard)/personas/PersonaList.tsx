"use client";

import { Box, Grid } from "@mui/material";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { PersonaDto } from "@myorg/shared/dto";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { PersonaCard } from "@/components/persona/PersonaCard";
import { personaKeys } from "@/lib/tanstack/keys";

interface Props {
    data?: PersonaDto[];
    error: unknown;
    /** Есть поиск/фильтр — пустой список значит «ничего не найдено», а не «нет персон» */
    filtered: boolean;
    onCreate: () => void;
}

export function PersonaList({ data, error, filtered, onCreate }: Props) {
    const t = useTranslations();
    const queryClient = useQueryClient();

    if (error && (!data || data.length === 0))
        return (
            <ErrorHandlerElement
                reset={() =>
                    queryClient.invalidateQueries({ queryKey: personaKeys.all })
                }
                error={error}
            />
        );

    if (data && data.length === 0)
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
                <GroupsOutlinedIcon
                    sx={{ fontSize: 56, color: "text.disabled" }}
                />
                <StyledTypography variant="h6" fontWeight={700}>
                    {filtered
                        ? t("feedback.empty.title")
                        : t("pages.admin.personas.empty")}
                </StyledTypography>
                {!filtered && (
                    <>
                        <StyledTypography
                            variant="body2"
                            color="text.secondary"
                            maxWidth={360}
                        >
                            {t("pages.admin.personas.emptyHint")}
                        </StyledTypography>
                        <StyledButton
                            variant="contained"
                            onClick={onCreate}
                            sx={{ mt: 1 }}
                        >
                            {t("pages.admin.personas.createFirst")}
                        </StyledButton>
                    </>
                )}
            </Box>
        );

    return (
        <Grid
            container
            spacing={1.5}
            columns={{ xs: 2, sm: 3, md: 4, lg: 5, xl: 6 }}
        >
            {data?.map((persona) => (
                <Grid size={1} key={persona.id}>
                    <PersonaCard persona={persona} />
                </Grid>
            ))}
        </Grid>
    );
}
