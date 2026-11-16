import { ImageProcessingConfig } from "@/infrastructure/file/img/image.types";

/** Аватар персоны: квадрат для карточек, webp */
export const PERSONA_AVATAR_PROCESSING: ImageProcessingConfig = {
    mode: "webp-resize",
    width: 512,
    height: 512,
    fit: "cover",
};

export const PERSONA_SORT_FIELDS = ["createdAt", "updatedAt", "name"] as const;
