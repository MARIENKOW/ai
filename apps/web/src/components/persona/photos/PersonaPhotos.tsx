"use client";

import { Box, Grid } from "@mui/material";
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined";
import AddIcon from "@mui/icons-material/Add";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { DatasetSidebar } from "@/components/persona/photos/DatasetSidebar";
import { DatasetPanel } from "@/components/persona/photos/DatasetPanel";
import { DatasetTips } from "@/components/persona/photos/DatasetTips";
import { usePrompt } from "@/hooks/usePrompt";
import { useDatasets } from "@/hooks/tanstack/useDatasets";
import { useCreateDataset } from "@/hooks/tanstack/useDatasetMutations";

const SET_PARAM = "set";

/** Вкладка «Фото»: наборы слева, выбранный набор справа. Выбор — в URL (?set=…) */
export function PersonaPhotos() {
    const t = useTranslations();
    const persona = useCurrentPersona();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { prompt, promptDialog } = usePrompt();
    const { data: datasets, error, refetch } = useDatasets(persona.id);
    const create = useCreateDataset(persona.id);

    const requested = searchParams.get(SET_PARAM);
    const selected =
        datasets?.find((d) => d.id === requested) ?? datasets?.[0] ?? null;

    const select = (id: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (id) params.set(SET_PARAM, id);
        else params.delete(SET_PARAM);
        const qs = params.toString();
        router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    };

    const handleCreate = async (askName: boolean) => {
        const name = askName
            ? await prompt({
                  title: t("pages.admin.personas.photos.newSet"),
                  label: t("pages.admin.personas.photos.setName"),
                  defaultValue: t("pages.admin.personas.photos.newSet"),
              })
            : t("pages.admin.personas.photos.defaultSetName");
        if (!name?.trim()) return;
        create.mutate(name.trim(), { onSuccess: (d) => select(d.id) });
    };

    if (error && !datasets) {
        return <ErrorHandlerElement error={error} reset={() => refetch()} />;
    }
    if (!datasets) return <LoadingElement />;

    // Наборов нет — сразу предлагаем создать первый (без вопроса об имени)
    if (datasets.length === 0) {
        return (
            <Box
                flex={1}
                py={6}
                display="flex"
                flexDirection="column"
                alignItems="center"
                gap={1.5}
                textAlign="center"
            >
                <CollectionsOutlinedIcon
                    sx={{ fontSize: 56, color: "text.disabled" }}
                />
                <StyledTypography variant="h6" fontWeight={700}>
                    {t("pages.admin.personas.photos.noSets.title")}
                </StyledTypography>
                <StyledTypography
                    variant="body2"
                    color="text.secondary"
                    maxWidth={420}
                >
                    {t("pages.admin.personas.photos.noSets.hint")}
                </StyledTypography>
                <StyledButton
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleCreate(false)}
                    loading={create.isPending}
                    sx={{ mt: 1 }}
                >
                    {t("pages.admin.personas.photos.noSets.create")}
                </StyledButton>
                <Box width="100%" maxWidth={520} mt={2} textAlign="left">
                    <DatasetTips defaultOpen />
                </Box>
            </Box>
        );
    }

    return (
        <>
            {promptDialog}
            <Grid container spacing={2} columns={{ xs: 1, md: 12 }}>
                <Grid size={{ xs: 1, md: 3, xl: 2 }}>
                    <Box sx={{ position: { md: "sticky" }, top: { md: 16 } }}>
                        <DatasetSidebar
                            datasets={datasets}
                            selectedId={selected?.id ?? null}
                            onSelect={select}
                            onCreate={() => handleCreate(true)}
                            creating={create.isPending}
                        />
                    </Box>
                </Grid>
                <Grid size={{ xs: 1, md: 9, xl: 10 }}>
                    {selected && (
                        <DatasetPanel
                            key={selected.id}
                            personaId={persona.id}
                            summary={selected}
                            onDeleted={() => select(null)}
                        />
                    )}
                </Grid>
            </Grid>
        </>
    );
}
