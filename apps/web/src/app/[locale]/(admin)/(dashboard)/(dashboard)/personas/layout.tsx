import { Box } from "@mui/material";
import { PhotoDndProvider } from "@/components/persona/shared/PhotoDndProvider";
import { SharedPhotosBar } from "@/components/persona/shared/SharedPhotosBar";

/**
 * Список персон и страницы персоны: над ними — «Общая папка» (фото без персоны).
 * Перетаскивание фото — одно на всё: из набора в папку и из папки в набор любой персоны
 */
export default function PersonasLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <PhotoDndProvider>
            <Box display="flex" flexDirection="column" flex={1}>
                {/* Отступы — как у страниц (ContainerComponent) */}
                <Box px={{ xs: 2, md: 4 }} pt={{ xs: 2, md: 4 }}>
                    <SharedPhotosBar />
                </Box>
                {children}
            </Box>
        </PhotoDndProvider>
    );
}
