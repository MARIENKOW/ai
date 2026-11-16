import { AiCapability, AiModelsOverviewDto } from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    SetDefaultAiModelDtoOutput,
    ToggleAiModelDtoOutput,
} from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";
import { toSearchParams } from "@/utils/toSearchParams";

const { path } = FULL_PATH_ENDPOINT.aiModels;
const { all, enabled, defaults } = ENDPOINT.aiModels;

const JSON_HEADERS = { "Content-Type": "application/json" };

export default class AiModelsService {
    /** Включённые и запускаемые на этом железе (для выбора в интерфейсе) */
    getAvailable: (
        capability?: AiCapability,
    ) => FetchCustomReturn<AiModelsOverviewDto>;
    /** Весь реестр — только SUPERADMIN */
    getAll: () => FetchCustomReturn<AiModelsOverviewDto>;
    setEnabled: (
        id: string,
        body: ToggleAiModelDtoOutput,
    ) => FetchCustomReturn<AiModelsOverviewDto>;
    setDefault: (
        capability: AiCapability,
        body: SetDefaultAiModelDtoOutput,
    ) => FetchCustomReturn<AiModelsOverviewDto>;
    clearDefault: (
        capability: AiCapability,
    ) => FetchCustomReturn<AiModelsOverviewDto>;

    constructor(api: FetchCustom) {
        this.getAvailable = (capability) => {
            const query = capability
                ? `?${toSearchParams({ capability })}`
                : "";
            return api<AiModelsOverviewDto>(`${path}${query}`, {
                method: "GET",
            });
        };

        this.getAll = () =>
            api<AiModelsOverviewDto>(`${path}/${all.path}`, { method: "GET" });

        this.setEnabled = (id, body) =>
            api<AiModelsOverviewDto>(`${path}/${id}/${enabled.path}`, {
                method: "PATCH",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.setDefault = (capability, body) =>
            api<AiModelsOverviewDto>(`${path}/${defaults.path}/${capability}`, {
                method: "PUT",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.clearDefault = (capability) =>
            api<AiModelsOverviewDto>(`${path}/${defaults.path}/${capability}`, {
                method: "DELETE",
            });
    }
}
