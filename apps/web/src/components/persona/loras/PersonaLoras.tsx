"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Box } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { useTranslations } from "next-intl";
import { TaskDto } from "@myorg/shared/dto";
import LoadingElement from "@/components/feedback/LoadingElement";
import ErrorHandlerElement from "@/components/feedback/error/ErrorHandlerElement";
import { StyledTypography } from "@/components/ui/StyledTypography";
import { StyledButton } from "@/components/ui/StyledButton";
import { useCurrentPersona } from "@/components/persona/PersonaContext";
import { CreateLoraDialog } from "@/components/persona/loras/CreateLoraDialog";
import { LoraCard } from "@/components/persona/loras/LoraCard";
import { useLoras } from "@/hooks/tanstack/useLoras";
import { isActiveTask, usePersonaTrainings } from "@/hooks/tanstack/useTasks";

/** Ссылка на карточку (?lora=) — туда ведут уведомления об обучении */
const LORA_PARAM = "lora";

/** Вкладка «LoRA»: «Обучить LoRA» (сразу обучение) и карточки LoRA персоны */
export function PersonaLoras() {
    const t = useTranslations();
    const persona = useCurrentPersona();
    const searchParams = useSearchParams();
    const highlighted = searchParams.get(LORA_PARAM);
    const [creating, setCreating] = useState(false);

    const { data: trainings } = usePersonaTrainings(persona.id);
    const tasks = trainings?.data ?? [];
    const loras = useLoras(persona.id, tasks.some(isActiveTask));

    // Задача сменила статус (началась, закончилась, упала, «Продолжить») — перечитываем сразу
    const statuses = tasks.map((task) => `${task.id}:${task.status}`).join();
    const { refetch } = loras;
    useEffect(() => {
        if (statuses) refetch();
    }, [statuses, refetch]);

    // Пришли по ссылке на LoRA — прокрутить к карточке
    const found = !!loras.data?.some((l) => l.id === highlighted);
    useEffect(() => {
        if (!found) return;
        document
            .getElementById(`lora-${highlighted}`)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, [found, highlighted]);

    if (loras.error && !loras.data)
        return (
            <ErrorHandlerElement
                error={loras.error}
                reset={() => loras.refetch()}
            />
        );
    if (!loras.data) return <LoadingElement />;

    const taskOf = (taskId: string | null): TaskDto | undefined =>
        tasks.find((task) => task.id === taskId);

    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <CreateLoraDialog
                open={creating}
                onClose={() => setCreating(false)}
            />

            {loras.data.length === 0 ? (
                <Box
                    py={6}
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    gap={1.5}
                    textAlign="center"
                >
                    <AutoAwesomeOutlinedIcon
                        sx={{ fontSize: 56, color: "text.disabled" }}
                    />
                    <StyledTypography variant="h6" fontWeight={700}>
                        {t("pages.admin.personas.lorasTab.empty.title")}
                    </StyledTypography>
                    <StyledTypography
                        variant="body2"
                        color="text.secondary"
                        maxWidth={440}
                    >
                        {t("pages.admin.personas.lorasTab.empty.hint")}
                    </StyledTypography>
                    <StyledButton
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setCreating(true)}
                        sx={{ mt: 1 }}
                    >
                        {t("pages.admin.personas.lorasTab.empty.create")}
                    </StyledButton>
                </Box>
            ) : (
                <>
                    <Box
                        display="flex"
                        alignItems="center"
                        justifyContent="space-between"
                        gap={1}
                    >
                        <StyledTypography variant="h6" fontWeight={700}>
                            {t("pages.admin.personas.lorasTab.title")} ·{" "}
                            {loras.data.length}
                        </StyledTypography>
                        <StyledButton
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => setCreating(true)}
                        >
                            {t("pages.admin.personas.lorasTab.create")}
                        </StyledButton>
                    </Box>
                    {loras.data.map((lora) => (
                        <LoraCard
                            key={lora.id}
                            lora={lora}
                            task={taskOf(lora.taskId)}
                            highlighted={lora.id === highlighted}
                        />
                    ))}
                </>
            )}
        </Box>
    );
}
