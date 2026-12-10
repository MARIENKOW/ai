"use client";

import { Box } from "@mui/material";
import { useLocale, useTranslations } from "next-intl";
import { ComfyFileDto } from "@myorg/shared/dto";
import { StyledTypography } from "@/components/ui/StyledTypography";

/** Имя файла для сравнения: «\\» → «/», без «/» в начале (ComfyUI на Windows отдаёт «\\») */
export const normalizeComfyFile = (file: string) =>
    file.trim().replace(/\\/g, "/").replace(/^\/+/, "");

/** «1,5 ГБ» / «228 МБ» — единицы на языке сайта */
export function formatFileSize(bytes: number, locale: string): string {
    const gb = bytes / 1024 ** 3;
    const [value, unit] =
        gb >= 1 ? [gb, "gigabyte"] : [bytes / 1024 ** 2, "megabyte"];
    return new Intl.NumberFormat(locale, {
        style: "unit",
        unit,
        maximumFractionDigits: 1,
    }).format(value);
}

/** Папка файла на диске (без имени) — путь целиком длинный, имя и так видно */
const folderOf = (file: ComfyFileDto): string | null => {
    if (!file.path) return null;
    const i = Math.max(file.path.lastIndexOf("\\"), file.path.lastIndexOf("/"));
    const name = file.name.split(/[\\/]/).pop() ?? file.name;
    return file.path.endsWith(name) && i > 0
        ? file.path.slice(0, i)
        : file.path;
};

/** Строка в списке файлов: имя, под ним — папка на диске и размер */
export function ComfyFileOption({
    file,
    note,
}: {
    file: ComfyFileDto;
    /** Пометка справа от имени («уже добавлена») */
    note?: string;
}) {
    const locale = useLocale();
    const folder = folderOf(file);
    const size = file.size !== null ? formatFileSize(file.size, locale) : null;
    return (
        <Box display="flex" flexDirection="column" minWidth={0}>
            <Box
                component="span"
                sx={{
                    fontFamily: "monospace",
                    fontSize: 13,
                    overflowWrap: "anywhere",
                }}
            >
                {file.name}
                {note && (
                    <Box
                        component="span"
                        sx={{
                            ml: 1,
                            fontSize: 12,
                            fontFamily: "inherit",
                            color: "text.secondary",
                        }}
                    >
                        {note}
                    </Box>
                )}
            </Box>
            {(folder || size) && (
                <StyledTypography
                    variant="caption"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                >
                    {[folder, size].filter(Boolean).join(" · ")}
                </StyledTypography>
            )}
        </Box>
    );
}

/** Под полем: где лежит выбранный файл на машине с ComfyUI */
export function ComfyFilePath({ file }: { file: ComfyFileDto | undefined }) {
    const t = useTranslations();
    const locale = useLocale();
    if (!file?.path) return null;
    return (
        <StyledTypography
            variant="caption"
            color="text.secondary"
            sx={{ fontFamily: "monospace", overflowWrap: "anywhere" }}
        >
            {t("pages.admin.aiModels.files.path", { path: file.path })}
            {file.size !== null && ` · ${formatFileSize(file.size, locale)}`}
        </StyledTypography>
    );
}
