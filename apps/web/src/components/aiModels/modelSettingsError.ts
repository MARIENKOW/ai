import { toast } from "sonner";
import { RootError } from "@myorg/shared/dto";
import { FULL_PATH_ROUTE } from "@myorg/shared/route";

/** Отказы запуска из-за настроек модели — к ним есть действие «Открыть настройки модели» */
const KEYS = [
    "tasks.error.settingsChanged",
    "tasks.error.weightsMissing",
    "tasks.error.filesMissing",
];

/**
 * «Повторить» / «Продолжить» / запуск отказали из-за настроек модели (изменились, закрыты, версия
 * весов не скачана) — уведомление. SUPERADMIN (push) — с кнопкой «Открыть настройки модели»
 * (страница модели: «по умолчанию», замки, версии весов); остальным — только текст (свои значения
 * они меняют в «Настроить» формы). Иначе false — покажет общий обработчик
 */
export function showModelSettingsError(
    error: unknown,
    openLabel: string,
    push: ((href: string) => void) | null,
): boolean {
    const root = (error as { data?: { root?: RootError[] } } | null)?.data
        ?.root?.[0];
    const key = root?.data?.key;
    const modelId = root?.data?.modelId;
    if (!root || !KEYS.includes(key) || typeof modelId !== "string") {
        return false;
    }
    toast.error(root.message, {
        position: "bottom-center",
        duration: 15_000,
        ...(push && {
            action: {
                label: openLabel,
                onClick: () =>
                    push(
                        `${FULL_PATH_ROUTE.admin.aiModels.path}/${encodeURIComponent(modelId)}`,
                    ),
            },
        }),
    });
    return true;
}
