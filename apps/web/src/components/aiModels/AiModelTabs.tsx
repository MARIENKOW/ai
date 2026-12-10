"use client";

import { Tab, Tabs } from "@mui/material";
import { useTranslations } from "next-intl";
import { AI_CAPABILITIES, AiCapability, AiModelDto } from "@myorg/shared/dto";

export type AiModelTab = "all" | AiCapability;

/** Вкладки, для которых есть хоть одна модель: «Все» + умения в порядке AI_CAPABILITIES */
export function aiModelTabs(models: AiModelDto[]): AiModelTab[] {
    return [
        "all",
        ...AI_CAPABILITIES.filter((c) =>
            models.some((m) => m.capabilities.includes(c)),
        ),
    ];
}

/** Вкладки «Базовых моделей» — по образцу PersonaTabs: «Все · N», «Фото по тексту · N»… */
export function AiModelTabs({
    models,
    value,
    onChange,
}: {
    models: AiModelDto[];
    value: AiModelTab;
    onChange: (tab: AiModelTab) => void;
}) {
    const t = useTranslations();
    const count = (tab: AiModelTab) =>
        tab === "all"
            ? models.length
            : models.filter((m) => m.capabilities.includes(tab)).length;

    return (
        <Tabs
            value={value}
            onChange={(_, next: AiModelTab) => onChange(next)}
            variant="scrollable"
            scrollButtons={false}
            sx={{
                minHeight: 44,
                borderBottom: "1px solid",
                borderColor: "divider",
                "& .MuiTab-root": {
                    minHeight: 44,
                    textTransform: "none",
                    fontWeight: 600,
                },
            }}
        >
            {aiModelTabs(models).map((tab) => (
                <Tab
                    key={tab}
                    value={tab}
                    label={`${
                        tab === "all"
                            ? t("pages.admin.aiModels.tabs.all")
                            : t(`pages.admin.aiModels.capability.${tab}`)
                    } · ${count(tab)}`}
                />
            ))}
        </Tabs>
    );
}
