"use client";

import BreadcrumbsComponent from "@/components/features/Breadcrumbs/BreadcrumbsComponent";
import { usePersona } from "@/hooks/tanstack/usePersonas";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { useTranslations } from "next-intl";

/**
 * Крошки страницы персоны. Имя берётся из того же кэша, что и шапка (usePersona),
 * поэтому после переименования обновляется сразу, без перезагрузки.
 */
export function PersonaBreadcrumbs({ id }: { id: string }) {
    const t = useTranslations();
    const { data: persona } = usePersona(id);
    const personasPath = FULL_PATH_ROUTE.admin.personas.path;

    return (
        <BreadcrumbsComponent
            options={[
                {
                    name: t("pages.admin.personas.name"),
                    href: personasPath,
                    key: "personas",
                },
                ...(persona
                    ? [
                          {
                              name: persona.name,
                              href: `${personasPath}/${id}`,
                              key: "persona",
                          },
                      ]
                    : []),
            ]}
        />
    );
}
