import BreadcrumbsComponent from "@/components/features/Breadcrumbs/BreadcrumbsComponent";
import { ContainerComponent } from "@/components/ui/Container";
import { Box } from "@mui/material";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { getTranslations } from "next-intl/server";
import * as uuid from "uuid";
import TasksComponent from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/tasks/TasksComponent";
import { Hydrate } from "@/lib/tanstack/Hydrate";
import { getQueryClient } from "@/lib/tanstack/queryClient";
import { parseListParams } from "@/lib/tanstack/parseListParams";
import { defaultTaskParams } from "@/lib/tanstack/listDefaults";
import { taskKeys } from "@/lib/tanstack/keys";
import TaskService from "@/services/task/task.service";
import { $apiAdminServer } from "@/utils/api/admin/fetch.admin.server";

const { getAll } = new TaskService($apiAdminServer);

export default async function TasksPage({
    searchParams,
}: {
    searchParams: Promise<unknown>;
}) {
    const parsed = parseListParams(await searchParams, defaultTaskParams);
    const queryClient = getQueryClient();
    try {
        await queryClient.prefetchQuery({
            queryKey: taskKeys.list(parsed),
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
                            name: t("pages.admin.tasks.name"),
                            href: FULL_PATH_ROUTE.admin.tasks.path,
                            key: uuid.v4(),
                        },
                    ]}
                />
            </Box>
            <Hydrate>
                <TasksComponent />
            </Hydrate>
        </ContainerComponent>
    );
}
