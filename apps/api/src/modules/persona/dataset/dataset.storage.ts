import { FileEntityType, Prisma } from "@/generated/prisma";
import { ImageService } from "@/infrastructure/file/img/image.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
    DATASET_ORIGINAL_PROCESSING,
    DATASET_TRAIN_PROCESSING,
} from "@/modules/persona/dataset/dataset.config";
import {
    datasetImageInclude,
    DatasetImageWithFiles,
} from "@/modules/persona/dataset/dataset.mapper";

/** Что ещё записать в фото набора, кроме файлов (источник, параметры генерации) */
export type DatasetImageExtra = Pick<
    Prisma.DatasetImageUncheckedCreateInput,
    "source" | "generation" | "caption"
>;

/**
 * Добавить фото в конец набора: оригиналы → копии для обучения → записи.
 * Каждый шаг при ошибке откатывает предыдущие (файлы и записи картинок).
 * Общая часть для загрузки вручную и для генерации (задача без DatasetService).
 */
export async function addDatasetImages(
    prisma: PrismaService,
    image: ImageService,
    datasetId: string,
    files: Express.Multer.File[],
    extra: DatasetImageExtra = {},
): Promise<DatasetImageWithFiles[]> {
    const originals = await image.uploadMany(
        files,
        FileEntityType.DATASET_ORIGINAL,
        DATASET_ORIGINAL_PROCESSING,
    );

    let trains: typeof originals;
    try {
        trains = await image.uploadMany(
            files,
            FileEntityType.DATASET_TRAIN,
            DATASET_TRAIN_PROCESSING,
        );
    } catch (err) {
        await image.deleteMany(originals.map((o) => o.id));
        throw err;
    }

    try {
        return await prisma.$transaction(async (tx) => {
            const last = await tx.datasetImage.aggregate({
                where: { datasetId },
                _max: { position: true },
            });
            const start = (last._max.position ?? -1) + 1;

            return Promise.all(
                originals.map((original, i) =>
                    tx.datasetImage.create({
                        data: {
                            ...extra,
                            datasetId,
                            originalId: original.id,
                            trainId: trains[i].id,
                            position: start + i,
                        },
                        include: datasetImageInclude,
                    }),
                ),
            );
        });
    } catch (err) {
        await image.deleteMany([
            ...originals.map((o) => o.id),
            ...trains.map((t) => t.id),
        ]);
        throw err;
    }
}

/** Картинка из памяти (например, от ComfyUI) в виде загруженного файла — для ImageService */
export const bufferAsUpload = (
    buffer: Buffer,
    filename: string,
    mimetype: string,
): Express.Multer.File =>
    ({
        fieldname: "images",
        originalname: filename,
        encoding: "7bit",
        mimetype,
        size: buffer.length,
        buffer,
    }) as Express.Multer.File;
