export const MODEL_PURPOSES = ["PHOTO", "VIDEO", "OTHER"] as const;
export type ModelPurpose = (typeof MODEL_PURPOSES)[number];

export interface PersonaModelBaseDto {
    id: string;
    /** Название из реестра; если модель убрали из реестра — её id */
    name: string;
    /** false — выключена в реестре, не запускается на этом железе или удалена из реестра */
    available: boolean;
}

export interface PersonaModelDatasetDto {
    id: string;
    name: string;
}

export interface PersonaModelDto {
    id: string;
    personaId: string;
    name: string;
    note: string | null;
    purpose: ModelPurpose;
    baseModel: PersonaModelBaseDto;
    dataset: PersonaModelDatasetDto | null;
    createdAt: string;
    updatedAt: string;
}
