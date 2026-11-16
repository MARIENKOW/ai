export type ImageProcessingConfig =
    | { mode: "original" } // сохранить как есть
    | { mode: "webp"; quality?: number } // конвертировать в WebP
    | {
          // WebP + ресайз
          mode: "webp-resize";
          width: number;
          height: number;
          fit?: "cover" | "contain" | "inside" | "outside" | "fill";
          /** Не увеличивать картинку, если она меньше width/height */
          withoutEnlargement?: boolean;
          /** Повернуть по EXIF (фото с телефона) — в webp тег ориентации теряется */
          autoOrient?: boolean;
          quality?: number;
      };
