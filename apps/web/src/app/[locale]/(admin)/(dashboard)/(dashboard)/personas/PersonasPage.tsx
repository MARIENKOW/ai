import BreadcrumbsComponent from "@/components/features/Breadcrumbs/BreadcrumbsComponent";
import { ContainerComponent } from "@/components/ui/Container";
import { Box } from "@mui/material";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { getTranslations } from "next-intl/server";
import * as uuid from "uuid";
import PersonasComponent from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/personas/PersonasComponent";
import { Hydrate } from "@/lib/tanstack/Hydrate";
import { getQueryClient } from "@/lib/tanstack/queryClient";
import { parseListParams } from "@/lib/tanstack/parseListParams";
import { defaultPersonaParams } from "@/lib/tanstack/listDefaults";
import { personaKeys } from "@/lib/tanstack/keys";
import PersonaService from "@/services/persona/persona.service";
import { $apiAdminServer } from "@/utils/api/admin/fetch.admin.server";

const { getAll } = new PersonaService($apiAdminServer);

export default async function PersonasPage({
    searchParams,
}: {
    searchParams: Promise<unknown>;
}) {
    const params = await searchParams;
    const parsed = parseListParams(params, defaultPersonaParams);
    const queryClient = getQueryClient();
    try {
        await queryClient.prefetchQuery({
            queryKey: personaKeys.list(parsed),
            queryFn: async () => (await getAll(parsed)).data,
        });
    } catch {
        // Нет данных — клиент загрузит сам и покажет ошибку
    }

    const t = await getTranslations();
    return (
        <ContainerComponent maxWidth={false} marging={false}>
            <Box mb={4} display={{ xs: "block", md: "none" }}>
                <BreadcrumbsComponent
                    options={[
                        {
                            name: t("pages.admin.name"),
                            href: FULL_PATH_ROUTE.admin.path,
                            key: uuid.v4(),
                        },
                        {
                            name: t("pages.admin.personas.name"),
                            href: FULL_PATH_ROUTE.admin.personas.path,
                            key: uuid.v4(),
                        },
                    ]}
                />
            </Box>
            <Hydrate>
                <PersonasComponent />
            </Hydrate>
        </ContainerComponent>
    );
}
