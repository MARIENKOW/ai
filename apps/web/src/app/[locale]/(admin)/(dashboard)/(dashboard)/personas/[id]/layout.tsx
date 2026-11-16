import BreadcrumbsComponent from "@/components/features/Breadcrumbs/BreadcrumbsComponent";
import { ContainerComponent } from "@/components/ui/Container";
import { Box } from "@mui/material";
import { PersonaDto } from "@myorg/shared/dto";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { getTranslations } from "next-intl/server";
import { Hydrate } from "@/lib/tanstack/Hydrate";
import { getQueryClient } from "@/lib/tanstack/queryClient";
import { personaKeys } from "@/lib/tanstack/keys";
import { PersonaShell } from "@/components/persona/PersonaShell";
import PersonaService from "@/services/persona/persona.service";
import { $apiAdminServer } from "@/utils/api/admin/fetch.admin.server";

const { get } = new PersonaService($apiAdminServer);

/** Общий layout вкладок персоны: данные грузятся один раз, вкладки меняют только содержимое */
export default async function PersonaLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const queryClient = getQueryClient();
    try {
        await queryClient.prefetchQuery({
            queryKey: personaKeys.detail(id),
            queryFn: async () => (await get(id)).data,
        });
    } catch {
        // Не найдена или нет доступа — PersonaShell покажет понятное сообщение
    }
    const persona = queryClient.getQueryData<PersonaDto>(
        personaKeys.detail(id),
    );

    const t = await getTranslations();
    return (
        <ContainerComponent maxWidth={false} marging={false}>
            <Box mb={2}>
                <BreadcrumbsComponent
                    options={[
                        {
                            name: t("pages.admin.personas.name"),
                            href: FULL_PATH_ROUTE.admin.personas.path,
                            key: "personas",
                        },
                        ...(persona
                            ? [
                                  {
                                      name: persona.name,
                                      href: `${FULL_PATH_ROUTE.admin.personas.path}/${id}`,
                                      key: "persona",
                                  },
                              ]
                            : []),
                    ]}
                />
            </Box>
            <Hydrate>
                <PersonaShell id={id}>{children}</PersonaShell>
            </Hydrate>
        </ContainerComponent>
    );
}
