import { AiCapability, AiModelDto, ComputeProfile } from "@myorg/shared/dto";
import {
    isAuxiliaryModel,
    ModelDefinition,
} from "@/modules/ai-models/registry/types";

export const mapAiModel = (
    model: ModelDefinition,
    profile: ComputeProfile,
    enabled: boolean,
    defaultFor: AiCapability[],
): AiModelDto => {
    const variant = model.variants[profile];
    return {
        id: model.id,
        name: model.name,
        description: model.description,
        strengths: [...model.strengths],
        capabilities: [...model.capabilities],
        auxiliary: isAuxiliaryModel(model),
        license: model.license ?? null,
        status: variant.status,
        resources: {
            vramGb: variant.vramGb ?? null,
            diskGb: variant.diskGb ?? null,
            speed: variant.speed ?? null,
            note: variant.note ?? null,
        },
        enabled,
        defaultFor,
    };
};
