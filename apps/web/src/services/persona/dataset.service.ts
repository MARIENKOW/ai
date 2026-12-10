import {
    DatasetImageDto,
    PersonaDatasetDetailsDto,
    PersonaDatasetDto,
    TaskDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreatePersonaDatasetDtoOutput,
    AugmentDatasetImagesDtoOutput,
    DescribeDatasetImagesDtoInput,
    GenerateDatasetImagesDtoOutput,
    UpdateDatasetImageDtoOutput,
    UpdatePersonaDatasetDtoOutput,
} from "@myorg/shared/form";
import { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";

const { datasets } = ENDPOINT.personas;
const { images } = datasets;

const JSON_HEADERS = { "Content-Type": "application/json" };

/** /personas/:personaId/datasets */
const base = (personaId: string) =>
    `${FULL_PATH_ENDPOINT.personas.path}/${personaId}/${datasets.path}`;

export default class DatasetService {
    getAll: (personaId: string) => FetchCustomReturn<PersonaDatasetDto[]>;
    get: (
        personaId: string,
        id: string,
    ) => FetchCustomReturn<PersonaDatasetDetailsDto>;
    create: (
        personaId: string,
        body: CreatePersonaDatasetDtoOutput,
    ) => FetchCustomReturn<PersonaDatasetDto>;
    update: (
        personaId: string,
        id: string,
        body: UpdatePersonaDatasetDtoOutput,
    ) => FetchCustomReturn<PersonaDatasetDto>;
    delete: (personaId: string, id: string) => FetchCustomReturn<void>;
    /** «Сгенерировать» в набор — возвращает задачу */
    generate: (
        personaId: string,
        id: string,
        body: GenerateDatasetImagesDtoOutput,
    ) => FetchCustomReturn<TaskDto>;
    /** «Дополнить» по фото-референсам (модель правки) — возвращает задачу генерации */
    augment: (
        personaId: string,
        id: string,
        body: AugmentDatasetImagesDtoOutput,
    ) => FetchCustomReturn<TaskDto>;
    /** «Описать фото» (Florence-2) — возвращает задачу; текст — в её result.items */
    describe: (
        personaId: string,
        id: string,
        body: DescribeDatasetImagesDtoInput,
    ) => FetchCustomReturn<TaskDto>;
    updateImage: (
        personaId: string,
        id: string,
        imageId: string,
        body: UpdateDatasetImageDtoOutput,
    ) => FetchCustomReturn<DatasetImageDto>;
    reorderImages: (
        personaId: string,
        id: string,
        ids: string[],
    ) => FetchCustomReturn<void>;
    deleteImages: (
        personaId: string,
        id: string,
        ids: string[],
    ) => FetchCustomReturn<void>;
    moveToShared: (
        personaId: string,
        id: string,
        ids: string[],
    ) => FetchCustomReturn<void>;
    moveImages: (
        personaId: string,
        id: string,
        ids: string[],
        toDatasetId: string,
    ) => FetchCustomReturn<void>;

    constructor(api: FetchCustom) {
        this.getAll = (personaId) =>
            api<PersonaDatasetDto[]>(base(personaId), { method: "GET" });

        this.get = (personaId, id) =>
            api<PersonaDatasetDetailsDto>(`${base(personaId)}/${id}`, {
                method: "GET",
            });

        this.create = (personaId, body) =>
            api<PersonaDatasetDto>(base(personaId), {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.update = (personaId, id, body) =>
            api<PersonaDatasetDto>(`${base(personaId)}/${id}`, {
                method: "PATCH",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.delete = (personaId, id) =>
            api<void>(`${base(personaId)}/${id}`, { method: "DELETE" });

        this.generate = (personaId, id, body) =>
            api<TaskDto>(`${base(personaId)}/${id}/${datasets.generate.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.augment = (personaId, id, body) =>
            api<TaskDto>(`${base(personaId)}/${id}/${datasets.augment.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.describe = (personaId, id, body) =>
            api<TaskDto>(`${base(personaId)}/${id}/${datasets.describe.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.updateImage = (personaId, id, imageId, body) =>
            api<DatasetImageDto>(
                `${base(personaId)}/${id}/${images.path}/${imageId}`,
                {
                    method: "PATCH",
                    body: JSON.stringify(body),
                    headers: JSON_HEADERS,
                },
            );

        this.reorderImages = (personaId, id, ids) =>
            api<void>(
                `${base(personaId)}/${id}/${images.path}/${images.order.path}`,
                {
                    method: "PUT",
                    body: JSON.stringify({ ids }),
                    headers: JSON_HEADERS,
                },
            );

        this.deleteImages = (personaId, id, ids) =>
            api<void>(`${base(personaId)}/${id}/${images.path}`, {
                method: "DELETE",
                body: JSON.stringify({ ids }),
                headers: JSON_HEADERS,
            });

        this.moveToShared = (personaId, id, ids) =>
            api<void>(
                `${base(personaId)}/${id}/${images.path}/${images.toShared.path}`,
                {
                    method: "POST",
                    body: JSON.stringify({ ids }),
                    headers: JSON_HEADERS,
                },
            );

        this.moveImages = (personaId, id, ids, toDatasetId) =>
            api<void>(
                `${base(personaId)}/${id}/${images.path}/${images.move.path}`,
                {
                    method: "POST",
                    body: JSON.stringify({ ids, toDatasetId }),
                    headers: JSON_HEADERS,
                },
            );
    }
}

/** Загрузка фото — через axios ради прогресса (как BlogImageService) */
export class DatasetUploadService {
    upload: (
        personaId: string,
        id: string,
        file: File,
        options: AxiosRequestConfig,
    ) => Promise<AxiosResponse<DatasetImageDto[]>>;

    constructor(api: AxiosInstance) {
        this.upload = (personaId, id, file, options) => {
            const formData = new FormData();
            formData.append("images", file);
            return api.post<DatasetImageDto[]>(
                `${base(personaId)}/${id}/${images.path}`,
                formData,
                options,
            );
        };
    }
}
