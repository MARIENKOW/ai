import TasksPage from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/tasks/TasksPage";

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<unknown>;
}) {
    return <TasksPage searchParams={searchParams} />;
}
