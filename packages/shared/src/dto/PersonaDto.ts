import { ImageDto } from "./ImageDto";

export interface PersonaOwnerDto {
    id: string;
    email: string;
}

export interface PersonaDto {
    id: string;
    name: string;
    note: string | null;
    avatar: ImageDto | null;
    isCopy: boolean;
    /** Заполняется только для SUPERADMIN; админ про владельцев не знает */
    owner: PersonaOwnerDto | null;
    datasetCount: number;
    modelCount: number;
    createdAt: string;
    updatedAt: string;
}
