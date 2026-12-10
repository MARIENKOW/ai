import { ImageDto } from "./ImageDto";
import type { Appearance } from "../form/schema/persona/AppearanceSchema";

export interface PersonaOwnerDto {
    id: string;
    email: string;
}

export interface PersonaDto {
    id: string;
    name: string;
    note: string | null;
    /** Паспорт внешности; null — не заполнен */
    appearance: Appearance | null;
    avatar: ImageDto | null;
    isCopy: boolean;
    /** Заполняется только для SUPERADMIN; админ про владельцев не знает */
    owner: PersonaOwnerDto | null;
    datasetCount: number;
    /** Сколько LoRA (обученных и учащихся) */
    loraCount: number;
    createdAt: string;
    updatedAt: string;
}
