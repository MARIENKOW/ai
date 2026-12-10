import { AiCapability, LoraDto, LoraOptionDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import { CreateLoraDtoOutput, UpdateLoraDtoOutput } from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";

const { loras, loraStop, loraOptions } = ENDPOINT.personas;
const JSON_HEADERS = { "Content-Type": "application/json" };

/** /personas/:personaId/loras */
const base = (personaId: string) =>
    `${FULL_PATH_ENDPOINT.personas.path}/${personaId}/${loras.path}`;

export default class LoraService {
    /** LoRA персоны (новые сверху) */
    getAll: (personaId: string) => FetchCustomReturn<LoraDto[]>;
    /** «Обучить LoRA» — запись и сразу задача «Обучение LoRA» */
    create: (
        personaId: string,
        body: CreateLoraDtoOutput,
    ) => FetchCustomReturn<LoraDto>;
    update: (
        personaId: string,
        id: string,
        body: UpdateLoraDtoOutput,
    ) => FetchCustomReturn<LoraDto>;
    /** «Остановить» обучение */
    stop: (personaId: string, id: string) => FetchCustomReturn<LoraDto>;
    delete: (personaId: string, id: string) => FetchCustomReturn<void>;
    /** LoRA для выбора в генерации / «Дополнить»: загруженные семейства + обученные персоны */
    options: (
        personaId: string,
        modelId: string,
        capability: AiCapability,
    ) => FetchCustomReturn<LoraOptionDto[]>;

    constructor(api: FetchCustom) {
        this.getAll = (personaId) =>
            api<LoraDto[]>(base(personaId), { method: "GET" });

        this.create = (personaId, body) =>
            api<LoraDto>(base(personaId), {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.update = (personaId, id, body) =>
            api<LoraDto>(`${base(personaId)}/${id}`, {
                method: "PATCH",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.stop = (personaId, id) =>
            api<LoraDto>(`${base(personaId)}/${id}/${loraStop.path}`, {
                method: "POST",
            });

        this.options = (personaId, modelId, capability) =>
            api<LoraOptionDto[]>(
                `${base(personaId)}/${loraOptions.path}?modelId=${encodeURIComponent(modelId)}&capability=${capability}`,
                { method: "GET" },
            );

        this.delete = (personaId, id) =>
            api<void>(`${base(personaId)}/${id}`, { method: "DELETE" });
    }
}
