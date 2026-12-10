"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Box, LinearProgress } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useTranslations } from "next-intl";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";
import { AiModelCard } from "@/components/aiModels/AiModelCard";
import {
    AiModelPageTab,
    AiModelPageTabs,
    aiModelPageTabs,
} from "@/components/aiModels/AiModelPageTabs";
import { AiModelLoras } from "@/components/aiModels/AiModelLoras";
import { AiModelVersions } from "@/components/aiModels/AiModelVersions";
import {
    AiModelParamsEditor,
    ParamsEditorSave,
} from "@/components/aiModels/AiModelParamsEditor";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledButton } from "@/components/ui/StyledButton";
import { StyledTypography } from "@/components/ui/StyledTypography";
import {
    useAiModelParams,
    useAiModelRegistry,
    useSaveAiModelParams,
} from "@/hooks/tanstack/useAiModels";
import { usePathname, useRouter } from "@/i18n/navigation";
import { paramFieldErrors } from "@/components/aiModels/paramErrors";

const TAB_PARAM = "tab";

export default function AiModelComponent({ id }: { id: string }) {
    const t = useTranslations();
    const router = useRouter();
    const registry = useAiModelRegistry();
    // Чьи настройки открыты: версия весов (нет — пока не выбрана в редакторе)
    const [weights, setWeights] = useState<string>();
    const params = useAiModelParams(id, weights);
    const save = useSaveAiModelParams();
    const [errors, setErrors] = useState<Record<string, string>>({});

    const model = registry.data?.models.find((m) => m.id === id);

    // Вкладка — в адресе (?tab=versions): переживает перезагрузку, ей можно поделиться
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const fromUrl = searchParams.get(TAB_PARAM) as AiModelPageTab | null;
    const tab: AiModelPageTab =
        model && fromUrl && aiModelPageTabs(model).includes(fromUrl)
            ? fromUrl
            : "general";
    const setTab = (next: AiModelPageTab) => {
        const params = new URLSearchParams(searchParams.toString());
        if (next === "general") params.delete(TAB_PARAM);
        else params.set(TAB_PARAM, next);
        const qs = params.toString();
        router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    };
    const error = registry.error ?? params.error;

    const handleSave = async ({
        values,
        locks,
        weightsId,
    }: ParamsEditorSave) => {
        if (!params.data) return false;
        setErrors({});
        try {
            await save.mutateAsync({
                id,
                body: {
                    values,
                    locks,
                    version: params.data.version,
                    weightsId,
                },
            });
            return true;
        } catch (e) {
            setErrors(paramFieldErrors(e));
            return false;
        }
    };

    const back = (
        <Box>
            <StyledButton
                startIcon={<ArrowBackIcon />}
                onClick={() => router.push(FULL_PATH_ROUTE.admin.aiModels.path)}
            >
                {t("pages.admin.aiModels.page.back")}
            </StyledButton>
        </Box>
    );

    if (error && !(model && params.data)) {
        return (
            <ErrorHandlerElement
                error={error}
                reset={() => {
                    registry.refetch();
                    params.refetch();
                }}
            />
        );
    }
    if (!registry.data || !params.data) return <LoadingElement />;
    if (!model) {
        return (
            <Box display="flex" flexDirection="column" gap={2}>
                <StyledTypography variant="h6">
                    {t("pages.admin.aiModels.page.notFound")}
                </StyledTypography>
                {back}
            </Box>
        );
    }

    return (
        <Box
            display="flex"
            flexDirection="column"
            gap={2}
            position="relative"
            pb={4}
        >
            {(registry.isFetching || params.isFetching) && (
                <LinearProgress
                    sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                    }}
                />
            )}
            {back}
            <AiModelCard model={model} />
            <AiModelPageTabs model={model} value={tab} onChange={setTab} />

            {/* Скрытые вкладки не размонтируем — несохранённые настройки не теряются */}
            <Box
                display={tab === "general" ? "flex" : "none"}
                flexDirection="column"
                gap={2}
            >
                <AiModelParamsEditor
                    // Новая версия значений (сохранили здесь или в другом окне) — черновик сбрасываем;
                    // фоновое обновление той же версии черновик не трогает
                    key={params.data.version}
                    model={model}
                    params={params.data}
                    mode="defaults"
                    saving={save.isPending}
                    errors={errors}
                    onSave={handleSave}
                    onView={setWeights}
                />
            </Box>
            {/* Версии весов: из реестра и добавленные на сайте (свои файлы и настройки) */}
            {tab === "versions" && <AiModelVersions model={model} />}
            {/* LoRA семейства модели (только у моделей, которые генерируют картинки) */}
            {tab === "loras" && (
                <AiModelLoras
                    model={model}
                    family={registry.data.models.filter(
                        (m) => m.loraFamily === model.loraFamily,
                    )}
                />
            )}
        </Box>
    );
}
