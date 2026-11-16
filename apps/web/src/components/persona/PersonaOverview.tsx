"use client";

import { Box, Grid } from "@mui/material";
import { useTranslations } from "next-intl";
import { smartDate } from "@myorg/shared/utils";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledDivider } from "@/components/ui/StyledDivider";
import { ClientDate } from "@/components/common/ClientDate";
import PersonaAvatarForm from "@/components/form/PersonaAvatarForm";
import PersonaUpdateForm from "@/components/form/PersonaUpdateForm";
import PersonaAppearanceForm from "@/components/form/PersonaAppearanceForm";
import { useCurrentPersona } from "@/components/persona/PersonaContext";

function Panel({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <Box
            sx={{
                height: "100%",
                p: 2,
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                gap: 2,
            }}
        >
            <StyledTypography variant="subtitle1" fontWeight={700}>
                {title}
            </StyledTypography>
            {children}
        </Box>
    );
}

function SummaryRow({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <Box display="flex" justifyContent="space-between" gap={2} py={0.75}>
            <StyledTypography variant="body2" color="text.secondary">
                {label}
            </StyledTypography>
            <Box textAlign="right">{children}</Box>
        </Box>
    );
}

export function PersonaOverview() {
    const t = useTranslations();
    const persona = useCurrentPersona();

    const date = (iso: string) => (
        <ClientDate
            date={iso}
            variant="body2"
            fontWeight={600}
            format={(d, locale) => smartDate({ date: d, locale })}
        />
    );

    return (
        <Grid container spacing={2} columns={{ xs: 1, md: 12 }}>
            <Grid size={{ xs: 1, md: 4 }}>
                <Panel title={t("pages.admin.personas.page.avatar")}>
                    <Box
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        gap={1.5}
                    >
                        <PersonaAvatarForm persona={persona} />
                        <StyledTypography
                            variant="caption"
                            color="text.secondary"
                            textAlign="center"
                        >
                            {t("pages.admin.personas.page.avatarHint")}
                        </StyledTypography>
                    </Box>
                </Panel>
            </Grid>

            <Grid size={{ xs: 1, md: 8 }}>
                <Panel title={t("pages.admin.personas.page.details")}>
                    <PersonaUpdateForm persona={persona} />
                </Panel>
            </Grid>

            <Grid size={{ xs: 1, md: 12 }}>
                <Panel title={t("pages.admin.personas.appearance.title")}>
                    <StyledTypography
                        variant="body2"
                        color="text.secondary"
                        mt={-1}
                    >
                        {t("pages.admin.personas.appearance.hint")}
                    </StyledTypography>
                    <PersonaAppearanceForm persona={persona} />
                </Panel>
            </Grid>

            <Grid size={{ xs: 1, md: 12 }}>
                <Panel title={t("pages.admin.personas.page.summary")}>
                    <Box>
                        <SummaryRow
                            label={t("pages.admin.personas.page.createdAt")}
                        >
                            {date(persona.createdAt)}
                        </SummaryRow>
                        <StyledDivider />
                        <SummaryRow
                            label={t("pages.admin.personas.page.updatedAt")}
                        >
                            {date(persona.updatedAt)}
                        </SummaryRow>
                        <StyledDivider />
                        <SummaryRow
                            label={t("pages.admin.personas.page.tabs.photos")}
                        >
                            <StyledTypography variant="body2" fontWeight={600}>
                                {t("pages.admin.personas.datasets", {
                                    count: persona.datasetCount,
                                })}
                            </StyledTypography>
                        </SummaryRow>
                        <StyledDivider />
                        <SummaryRow
                            label={t("pages.admin.personas.page.tabs.models")}
                        >
                            <StyledTypography variant="body2" fontWeight={600}>
                                {t("pages.admin.personas.models", {
                                    count: persona.modelCount,
                                })}
                            </StyledTypography>
                        </SummaryRow>
                    </Box>
                </Panel>
            </Grid>
        </Grid>
    );
}
