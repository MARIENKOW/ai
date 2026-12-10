import {
    AiCapability,
    AiEngineStatusDto,
    AiTrainerStatusDto,
    AiLoaderSlot,
    AiModelParamsDto,
    AiModelsOverviewDto,
    ModelLoraDto,
    ComfyFilesDto,
    ModelLoraFilesDto,
} from "@myorg/shared/dto";
import { ENDPOINT, FULL_PATH_ENDPOINT } from "@myorg/shared/endpoints";
import {
    SaveModelLoraDtoInput,
    SaveModelVersionDtoInput,
    SetDefaultAiModelDtoOutput,
    ToggleAiModelDtoOutput,
    UpdateAiModelParamsDtoInput,
    UpdateMyAiModelParamsDtoInput,
} from "@myorg/shared/form";
import { FetchCustom, FetchCustomReturn } from "@/utils/api";
import { toSearchParams } from "@/utils/toSearchParams";

const { path } = FULL_PATH_ENDPOINT.aiModels;
const {
    all,
    enabled,
    defaults,
    engine,
    trainer,
    params,
    mine,
    loras,
    loraFiles,
    versions,
    versionFiles,
    versionMain,
} = ENDPOINT.aiModels;

/** ?weights= — чьи настройки (версия весов); нет — выбранная мной */
const weightsQuery = (weights?: string) =>
    weights ? `?${toSearchParams({ weights }).toString()}` : "";

const JSON_HEADERS = { "Content-Type": "application/json" };

export default class AiModelsService {
    /** Включённые и запускаемые на этом железе (для выбора в интерфейсе) */
    getAvailable: (
        capabilities?: AiCapability[],
        withFiles?: boolean,
    ) => FetchCustomReturn<AiModelsOverviewDto>;
    /** Весь реестр — только SUPERADMIN */
    getAll: () => FetchCustomReturn<AiModelsOverviewDto>;
    /** Состояние движка генерации (ComfyUI) — только SUPERADMIN */
    getEngine: () => FetchCustomReturn<AiEngineStatusDto>;
    /** Состояние программы обучения LoRA (AI-Toolkit) — только SUPERADMIN */
    getTrainer: () => FetchCustomReturn<AiTrainerStatusDto>;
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
    /** Все уровни значений настроек модели — только SUPERADMIN */
    getParams: (
        id: string,
        weights?: string,
    ) => FetchCustomReturn<AiModelParamsDto>;
    /** «По умолчанию» и замки — только SUPERADMIN */
    setParams: (
        id: string,
        body: UpdateAiModelParamsDtoInput,
    ) => FetchCustomReturn<AiModelParamsDto>;
    /** Мои значения настроек модели */
    getMine: (
        id: string,
        weights?: string,
    ) => FetchCustomReturn<AiModelParamsDto>;
    setMine: (
        id: string,
        body: UpdateMyAiModelParamsDtoInput,
    ) => FetchCustomReturn<AiModelParamsDto>;
    /** Загруженные LoRA семейства модели */
    getLoras: (id: string) => FetchCustomReturn<ModelLoraDto[]>;
    /** Файлы в папках LoRA ComfyUI — только SUPERADMIN */
    getLoraFiles: (id: string) => FetchCustomReturn<ModelLoraFilesDto>;
    createLora: (
        id: string,
        body: SaveModelLoraDtoInput,
    ) => FetchCustomReturn<ModelLoraDto>;
    updateLora: (
        id: string,
        loraId: string,
        body: SaveModelLoraDtoInput,
    ) => FetchCustomReturn<ModelLoraDto>;
    deleteLora: (id: string, loraId: string) => FetchCustomReturn<void>;
    /** Файлы папки ComfyUI для слота-загрузчика (добавление версии весов) — SUPERADMIN */
    getVersionFiles: (
        id: string,
        slot: AiLoaderSlot,
    ) => FetchCustomReturn<ComfyFilesDto>;
    createVersion: (
        id: string,
        body: SaveModelVersionDtoInput,
    ) => FetchCustomReturn<void>;
    updateVersion: (
        id: string,
        versionId: string,
        body: SaveModelVersionDtoInput,
    ) => FetchCustomReturn<void>;
    deleteVersion: (id: string, versionId: string) => FetchCustomReturn<void>;
    /** Сделать версию основной (первой, по умолчанию в коде) */
    setMainVersion: (id: string, versionId: string) => FetchCustomReturn<void>;

    constructor(api: FetchCustom) {
        // Несколько умений через запятую: модель должна уметь все
        // withFiles — ещё и какие версии весов скачаны в ComfyUI
        this.getAvailable = (capabilities, withFiles) => {
            const params = toSearchParams({
                capability: capabilities?.length
                    ? capabilities.join(",")
                    : undefined,
                files: withFiles ? "1" : undefined,
            }).toString();
            const query = params ? `?${params}` : "";
            return api<AiModelsOverviewDto>(`${path}${query}`, {
                method: "GET",
            });
        };

        this.getAll = () =>
            api<AiModelsOverviewDto>(`${path}/${all.path}`, { method: "GET" });

        this.getEngine = () =>
            api<AiEngineStatusDto>(`${path}/${engine.path}`, {
                method: "GET",
            });

        this.getTrainer = () =>
            api<AiTrainerStatusDto>(`${path}/${trainer.path}`, {
                method: "GET",
            });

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

        this.getParams = (id, weights) =>
            api<AiModelParamsDto>(
                `${path}/${id}/${params.path}${weightsQuery(weights)}`,
                { method: "GET" },
            );

        this.setParams = (id, body) =>
            api<AiModelParamsDto>(`${path}/${id}/${params.path}`, {
                method: "PUT",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.getMine = (id, weights) =>
            api<AiModelParamsDto>(
                `${path}/${id}/${mine.path}${weightsQuery(weights)}`,
                { method: "GET" },
            );

        this.setMine = (id, body) =>
            api<AiModelParamsDto>(`${path}/${id}/${mine.path}`, {
                method: "PUT",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.clearDefault = (capability) =>
            api<AiModelsOverviewDto>(`${path}/${defaults.path}/${capability}`, {
                method: "DELETE",
            });

        this.getLoras = (id) =>
            api<ModelLoraDto[]>(`${path}/${id}/${loras.path}`, {
                method: "GET",
            });

        this.getLoraFiles = (id) =>
            api<ModelLoraFilesDto>(`${path}/${id}/${loraFiles.path}`, {
                method: "GET",
            });

        this.createLora = (id, body) =>
            api<ModelLoraDto>(`${path}/${id}/${loras.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.updateLora = (id, loraId, body) =>
            api<ModelLoraDto>(`${path}/${id}/${loras.path}/${loraId}`, {
                method: "PUT",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.deleteLora = (id, loraId) =>
            api<void>(`${path}/${id}/${loras.path}/${loraId}`, {
                method: "DELETE",
            });

        this.getVersionFiles = (id, slot) =>
            api<ComfyFilesDto>(
                `${path}/${id}/${versionFiles.path}?${toSearchParams({ slot }).toString()}`,
                { method: "GET" },
            );

        this.createVersion = (id, body) =>
            api<void>(`${path}/${id}/${versions.path}`, {
                method: "POST",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.updateVersion = (id, versionId, body) =>
            api<void>(`${path}/${id}/${versions.path}/${versionId}`, {
                method: "PUT",
                body: JSON.stringify(body),
                headers: JSON_HEADERS,
            });

        this.setMainVersion = (id, versionId) =>
            api<void>(
                `${path}/${id}/${versions.path}/${versionId}/${versionMain.path}`,
                { method: "PUT" },
            );

        this.deleteVersion = (id, versionId) =>
            api<void>(`${path}/${id}/${versions.path}/${versionId}`, {
                method: "DELETE",
            });
    }
}
