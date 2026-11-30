// Página elegida de un listado de grupos. Antes se repetía en cada listado.
import { useState } from "react";

// Cambiar `key` (grupo, filtros, periodo u orden) vuelve a la primera página.
export function useKeyedPage(key: string): [number, (page: number) => void] {
    const [chosen, setChosen] = useState({ key: "", page: 1 });
    return [chosen.key === key ? chosen.page : 1, (page) => setChosen({ key, page })];
}
