import { PersonaModelDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    CreatePersonaModelDtoOutput,
    UpdatePersonaModelDtoOutput,
} from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";

const { models } = ENDPOINT.personas;
const JSON_HEADERS = { "Content-Type": "application/json" };

/** /personas/:personaId/models */
const base = (personaId: string) =>
    `${FULL_PATH_ENDPOINT.personas.path}/${personaId}/${models.path}`;

export default class PersonaModelService {
    getAll: (personaId: string) => FetchCustomReturn<PersonaModelDto[]>;
    create: (
        personaId: string,
        body: CreatePersonaModelDtoOutput,
    ) => FetchCustomReturn<PersonaModelDto>;
    update: (
        personaId: string,
        id: string,
        body: UpdatePersonaModelDtoOutput,
    ) => FetchCustomReturn<PersonaModelDto>;
    delete: (personaId: string, id: string) => FetchCustomReturn<void>;

    constructor(api: FetchCustom) {
        this.getAll = (personaId) =>
            api<PersonaModelDto[]>(base(personaId), { method: "GET" });

        this.create = (personaId, body) =>
            api<PersonaModelDto>(base(personaId), {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.update = (personaId, id, body) =>
            api<PersonaModelDto>(`${base(personaId)}/${id}`, {
                method: "PATCH",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.delete = (personaId, id) =>
            api<void>(`${base(personaId)}/${id}`, { method: "DELETE" });
    }
}
