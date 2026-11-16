import HeaderAdmin from "@/components/layout/header/admin/HeaderAdmin";
import { TaskEventsProvider } from "@/components/task/TaskEventsProvider";

export default async function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        // Живые обновления задач — на всю админку: счётчики, уведомления о завершении
        <TaskEventsProvider>
            <HeaderAdmin />
            {children}
        </TaskEventsProvider>
    );
}
