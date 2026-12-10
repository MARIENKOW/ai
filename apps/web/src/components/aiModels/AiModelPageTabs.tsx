"use client";

import { Tab, Tabs } from "@mui/material";
import { useTranslations } from "next-intl";
import { AiModelDto } from "@myorg/shared/dto";

export type AiModelPageTab = "general" | "versions" | "loras";

/** Какие вкладки есть у модели: «Основные» всегда; версии — если можно добавлять; LoRA — если генерирует */
export function aiModelPageTabs(model: AiModelDto): AiModelPageTab[] {
    return [
        "general",
        ...(model.slots.length > 0 ? (["versions"] as const) : []),
        ...(model.lorasSupported ? (["loras"] as const) : []),
    ];
}

/** Вкладки страницы модели — по образцу AiModelTabs: «Основные», «Версии весов · N», «LoRA» */
export function AiModelPageTabs({
    model,
    value,
    onChange,
}: {
    model: AiModelDto;
    value: AiModelPageTab;
    onChange: (tab: AiModelPageTab) => void;
}) {
    const t = useTranslations();
    return (
        <Tabs
            value={value}
            onChange={(_, next: AiModelPageTab) => onChange(next)}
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
            {aiModelPageTabs(model).map((tab) => (
                <Tab
                    key={tab}
                    value={tab}
                    label={
                        tab === "versions"
                            ? `${t("pages.admin.aiModels.page.tabs.versions")} · ${model.weights.length}`
                            : t(`pages.admin.aiModels.page.tabs.${tab}`)
                    }
                />
            ))}
        </Tabs>
    );
}
