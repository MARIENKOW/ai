"use client";

import { useState } from "react";
import { Box, Grid } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { useTranslations } from "next-intl";
import { PersonaModelDto } from "@myorg/shared/dto";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { PersonaModelCard } from "@/components/persona/models/PersonaModelCard";
import { PersonaModelDialog } from "@/components/persona/models/PersonaModelDialog";
import { usePersonaModels } from "@/hooks/tanstack/usePersonaModels";
import { useDatasets } from "@/hooks/tanstack/useDatasets";

/** Вкладка «Модели»: карточки моделей персоны + окно создания/правки */
export function PersonaModels() {
    const t = useTranslations();
    const persona = useCurrentPersona();
    const { data: models, error, refetch } = usePersonaModels(persona.id);
    const { data: datasets } = useDatasets(persona.id);
    // undefined — окно закрыто, null — создание, модель — правка
    const [dialog, setDialog] = useState<PersonaModelDto | null | undefined>(
        undefined,
    );

    if (error && !models)
        return <ErrorHandlerElement error={error} reset={() => refetch()} />;
    if (!models) return <LoadingElement />;

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <PersonaModelDialog
                personaId={persona.id}
                open={dialog !== undefined}
                model={dialog ?? undefined}
                onClose={() => setDialog(undefined)}
            />

            {models.length === 0 ? (
                <Box
                    py={6}
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    gap={1.5}
                    textAlign="center"
                >
                    <AutoAwesomeOutlinedIcon
                        sx={{ fontSize: 56, color: "text.disabled" }}
                    />
                    <StyledTypography variant="h6" fontWeight={700}>
                        {t("pages.admin.personas.modelsTab.empty.title")}
                    </StyledTypography>
                    <StyledTypography
                        variant="body2"
                        color="text.secondary"
                        maxWidth={440}
                    >
                        {t("pages.admin.personas.modelsTab.empty.hint")}
                    </StyledTypography>
                    <StyledButton
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setDialog(null)}
                        sx={{ mt: 1 }}
                    >
                        {t("pages.admin.personas.modelsTab.empty.create")}
                    </StyledButton>
                </Box>
            ) : (
                <>
                    <Box
                        display="flex"
                        alignItems="center"
                        justifyContent="space-between"
                        gap={1}
                    >
                        <StyledTypography variant="h6" fontWeight={700}>
                            {t("pages.admin.personas.modelsTab.title")} ·{" "}
                            {models.length}
                        </StyledTypography>
                        <StyledButton
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => setDialog(null)}
                        >
                            {t("pages.admin.personas.modelsTab.create")}
                        </StyledButton>
                    </Box>
                    <Grid
                        container
                        spacing={1.5}
                        columns={{ xs: 1, md: 2, xl: 3 }}
                    >
                        {models.map((m) => (
                            <Grid size={1} key={m.id}>
                                <PersonaModelCard
                                    model={m}
                                    dataset={datasets?.find(
                                        (d) => d.id === m.dataset?.id,
                                    )}
                                    onEdit={() => setDialog(m)}
                                />
                            </Grid>
                        ))}
                    </Grid>
                </>
            )}
        </Box>
    );
}
