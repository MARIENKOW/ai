import BreadcrumbsComponent from "@/components/features/Breadcrumbs/BreadcrumbsComponent";
import { ContainerComponent } from "@/components/ui/Container";
import { Box } from "@mui/material";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { getTranslations } from "next-intl/server";
import * as uuid from "uuid";
import AiModelsComponent from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/ai-models/AiModelsComponent";
import { Hydrate } from "@/lib/tanstack/Hydrate";
import { getQueryClient } from "@/lib/tanstack/queryClient";
import { aiModelKeys } from "@/lib/tanstack/keys";
import AiModelsService from "@/services/aiModels/aiModels.service";
import { $apiAdminServer } from "@/utils/api/admin/fetch.admin.server";

const { getAll } = new AiModelsService($apiAdminServer);

export default async function AiModelsPage() {
    const queryClient = getQueryClient();
    try {
        await queryClient.prefetchQuery({
            queryKey: aiModelKeys.registry(),
            queryFn: async () => (await getAll()).data,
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
                            name: t("pages.admin.aiModels.name"),
                            href: FULL_PATH_ROUTE.admin.aiModels.path,
                            key: uuid.v4(),
                        },
                    ]}
                />
            </Box>
            <Hydrate>
                <AiModelsComponent />
            </Hydrate>
        </ContainerComponent>
    );
}
