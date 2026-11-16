import { Injectable, PipeTransform } from "@nestjs/common";
import sharp from "sharp";
import { ValidationException } from "@/common/exception/validation.exception";
import { ImageValidationConfig } from "@myorg/shared/form";
import { MessageKeyType } from "@myorg/shared/i18n";

export interface ImageFilesValidationOptions {
    /** Имя поля формы — для ошибок */
    field: string;
    config: ImageValidationConfig;
    maxFiles: number;
    /** Минимум по короткой стороне, px */
    minSide?: number;
    messages: {
        tooLarge: MessageKeyType;
        tooMany: MessageKeyType;
        tooSmall?: MessageKeyType;
    };
}

/**
 * Проверка нескольких картинок за раз (как AvatarValidationPipe, но для массива):
 * реальный тип по содержимому, размер файла, количество и минимальные размеры.
 */
@Injectable()
export class ImageFilesValidationPipe implements PipeTransform {
    constructor(private readonly options: ImageFilesValidationOptions) {}

    async transform(
        files: Express.Multer.File[] | undefined,
    ): Promise<Express.Multer.File[]> {
        const { maxFiles, messages } = this.options;

        if (!files || files.length === 0) this.fail("form.required");
        if (files.length > maxFiles) this.fail(messages.tooMany);

        for (const file of files) await this.validateOne(file);
        return files;
    }

    private async validateOne(file: Express.Multer.File): Promise<void> {
        const { config, minSide, messages } = this.options;

        // Проверка реального типа по magic bytes — не доверяем заголовку
        const { fileTypeFromBuffer } = await import("file-type");
        const detected = await fileTypeFromBuffer(file.buffer);
        if (!detected || !config.allowedMimeTypes.includes(detected.mime)) {
            this.fail("form.file.unsupportedType");
        }
        file.mimetype = detected.mime;

        if (file.size > config.maxFileSizeBytes) this.fail(messages.tooLarge);

        if (minSide && messages.tooSmall) {
            const meta = await sharp(file.buffer)
                .metadata()
                .catch(() => null);
            if (!meta?.width || !meta.height) this.fail("form.file.unreadable");
            if (Math.min(meta.width, meta.height) < minSide) {
                this.fail(messages.tooSmall);
            }
        }
    }

    private fail(key: MessageKeyType): never {
        throw new ValidationException<Record<string, unknown>>({
            fields: { [this.options.field]: [key] },
        });
    }
}
