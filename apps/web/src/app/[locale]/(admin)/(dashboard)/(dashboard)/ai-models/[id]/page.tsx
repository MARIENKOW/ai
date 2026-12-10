import BreadcrumbsComponent from "@/components/features/Breadcrumbs/BreadcrumbsComponent";
import { ContainerComponent } from "@/components/ui/Container";
import { Box } from "@mui/material";
import { AiModelsOverviewDto } from "@myorg/shared/dto";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { getTranslations } from "next-intl/server";
import AiModelComponent from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/ai-models/[id]/AiModelComponent";
import { Hydrate } from "@/lib/tanstack/Hydrate";
import { getQueryClient } from "@/lib/tanstack/queryClient";
import { aiModelKeys } from "@/lib/tanstack/keys";
import AiModelsService from "@/services/aiModels/aiModels.service";
import { $apiAdminServer } from "@/utils/api/admin/fetch.admin.server";

const { getAll, getParams } = new AiModelsService($apiAdminServer);

/** Страница модели (SUPERADMIN): карточка, версии весов, значения по умолчанию и замки */
export default async function Page({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const queryClient = getQueryClient();
    try {
        await Promise.all([
            queryClient.prefetchQuery({
                queryKey: aiModelKeys.registry(),
                queryFn: async () => (await getAll()).data,
            }),
            queryClient.prefetchQuery({
                queryKey: aiModelKeys.params(id),
                queryFn: async () => (await getParams(id)).data,
            }),
        ]);
    } catch {
        // Нет данных — клиент загрузит сам и покажет ошибку
    }
    const model = queryClient
        .getQueryData<AiModelsOverviewDto>(aiModelKeys.registry())
        ?.models.find((m) => m.id === id);

    const t = await getTranslations();
    return (
        <ContainerComponent maxWidth={false} marging={false}>
            <Box mb={2}>
                <BreadcrumbsComponent
                    options={[
                        {
                            name: t("pages.admin.aiModels.name"),
                            href: FULL_PATH_ROUTE.admin.aiModels.path,
                            key: "ai-models",
                        },
                        ...(model
                            ? [
                                  {
                                      name: model.name,
                                      href: `${FULL_PATH_ROUTE.admin.aiModels.path}/${id}`,
                                      key: "model",
                                  },
                              ]
                            : []),
                    ]}
                />
            </Box>
            <Hydrate>
                <AiModelComponent id={id} />
            </Hydrate>
        </ContainerComponent>
    );
}
