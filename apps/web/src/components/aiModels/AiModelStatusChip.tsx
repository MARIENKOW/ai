"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import BlockIcon from "@mui/icons-material/Block";
import { useTranslations } from "next-intl";
import { AiModelHardwareStatus } from "@myorg/shared/dto";
import { StyledChip } from "@/components/ui/StyledChip";

export const STATUS_COLOR = {
    ok: "success",
    experimental: "warning",
    unsupported: "error",
} as const satisfies Record<AiModelHardwareStatus, string>;

const STATUS_ICON = {
    ok: <CheckCircleOutlineIcon />,
    experimental: <ScienceOutlinedIcon />,
    unsupported: <BlockIcon />,
} satisfies Record<AiModelHardwareStatus, React.ReactElement>;

/** Статус модели на текущем железе: работает / экспериментально / не поддерживается */
export function AiModelStatusChip({
    status,
    size = "small",
}: {
    status: AiModelHardwareStatus;
    size?: "small" | "medium";
}) {
    const t = useTranslations();
    return (
        <StyledChip
            icon={STATUS_ICON[status]}
            label={t(`pages.admin.aiModels.status.${status}`)}
            color={STATUS_COLOR[status]}
            size={size}
            variant="outlined"
            sx={{ flexShrink: 0, fontWeight: 600 }}
        />
    );
}
