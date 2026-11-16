import PersonasPage from "@/app/[locale]/(admin)/(dashboard)/(dashboard)/personas/PersonasPage";

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<unknown>;
}) {
    return <PersonasPage searchParams={searchParams} />;
}
