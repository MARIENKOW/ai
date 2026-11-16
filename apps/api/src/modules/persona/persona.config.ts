import { ImageProcessingConfig } from "@/infrastructure/file/img/image.types";

/** Аватар персоны: квадрат для карточек, webp */
export const PERSONA_AVATAR_PROCESSING: ImageProcessingConfig = {
    mode: "webp-resize",
    width: 512,
    height: 512,
    fit: "cover",
    autoOrient: true,
};

/** Потолок размера страницы списка — чтобы нельзя было запросить всё разом */
export const PERSONA_LIST_MAX_LIMIT = 100;

export const PERSONA_SORT_FIELDS = ["createdAt", "updatedAt", "name"] as const;
