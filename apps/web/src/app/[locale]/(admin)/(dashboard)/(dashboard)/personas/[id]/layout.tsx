import { ContainerComponent } from "@/components/ui/Container";
import { Box } from "@mui/material";
import { Hydrate } from "@/lib/tanstack/Hydrate";
import { getQueryClient } from "@/lib/tanstack/queryClient";
import { personaKeys } from "@/lib/tanstack/keys";
import { PersonaShell } from "@/components/persona/PersonaShell";
import { PersonaBreadcrumbs } from "@/components/persona/PersonaBreadcrumbs";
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
    return (
        <ContainerComponent maxWidth={false} marging={false}>
            <Hydrate>
                <Box mb={2}>
                    <PersonaBreadcrumbs id={id} />
                </Box>
                <PersonaShell id={id}>{children}</PersonaShell>
            </Hydrate>
        </ContainerComponent>
    );
}
