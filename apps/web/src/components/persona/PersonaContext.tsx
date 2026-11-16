"use client";

import { createContext, useContext } from "react";
import { PersonaDto } from "@myorg/shared/dto";

const PersonaContext = createContext<PersonaDto | null>(null);

export const PersonaProvider = PersonaContext.Provider;

/** Текущая персона внутри страницы персоны (её кладёт PersonaShell) */
export function useCurrentPersona(): PersonaDto {
    const persona = useContext(PersonaContext);
    if (!persona) throw new Error("useCurrentPersona: нет PersonaShell выше");
    return persona;
}
