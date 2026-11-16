import { ImageDto, PagedResult, PersonaDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreatePersonaDtoOutput,
    UpdatePersonaAppearanceDtoOutput,
    UpdatePersonaDtoOutput,
} from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";
import { PersonaParams } from "@/lib/tanstack/listDefaults";
import { toSearchParams } from "@/utils/toSearchParams";

const { path } = FULL_PATH_ENDPOINT.personas;
const { avatar, appearance } = ENDPOINT.personas;

const JSON_HEADERS = { "Content-Type": "application/json" };

export default class PersonaService {
    getAll: (
        params: PersonaParams,
    ) => FetchCustomReturn<PagedResult<PersonaDto>>;
    get: (id: string) => FetchCustomReturn<PersonaDto>;
    create: (body: CreatePersonaDtoOutput) => FetchCustomReturn<PersonaDto>;
    update: (
        id: string,
        body: UpdatePersonaDtoOutput,
    ) => FetchCustomReturn<PersonaDto>;
    delete: (id: string) => FetchCustomReturn<void>;
    changeAvatar: (id: string, file: File) => FetchCustomReturn<ImageDto>;
    deleteAvatar: (id: string) => FetchCustomReturn<void>;
    updateAppearance: (
        id: string,
        body: UpdatePersonaAppearanceDtoOutput,
    ) => FetchCustomReturn<PersonaDto>;
    avatarFromDataset: (
        id: string,
        datasetImageId: string,
    ) => FetchCustomReturn<ImageDto>;

    constructor(api: FetchCustom) {
        this.getAll = ({ ownerId, ...params }) => {
            // Пустой ownerId не шлём: API проверяет его как UUID
            const query = toSearchParams({
                ...params,
                ownerId: ownerId || undefined,
            });
            return api<PagedResult<PersonaDto>>(`${path}?${query}`, {
                method: "GET",
            });
        };

        this.get = (id) => api<PersonaDto>(`${path}/${id}`, { method: "GET" });

        this.create = (body) =>
            api<PersonaDto>(path, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.update = (id, body) =>
            api<PersonaDto>(`${path}/${id}`, {
                method: "PATCH",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.delete = (id) => api<void>(`${path}/${id}`, { method: "DELETE" });

        this.changeAvatar = (id, file) => {
            const formData = new FormData();
            formData.append("image", file);
            return api<ImageDto>(`${path}/${id}/${avatar.path}`, {
                method: "POST",
                body: formData,
            });
        };

        this.avatarFromDataset = (id, datasetImageId) =>
            api<ImageDto>(
                `${path}/${id}/${avatar.path}/${avatar.fromDataset.path}`,
                {
                    method: "POST",
                    body: JSON.stringify({ datasetImageId }),
                    headers: JSON_HEADERS,
                },
            );

        this.updateAppearance = (id, body) =>
            api<PersonaDto>(`${path}/${id}/${appearance.path}`, {
                method: "PATCH",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.deleteAvatar = (id) =>
            api<void>(`${path}/${id}/${avatar.path}`, { method: "DELETE" });
    }
}
