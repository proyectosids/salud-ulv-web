// activity-states.ts
import { useCallback, useEffect, useState } from "react";
import type { IListActivities } from "../../../core/application/repos/usecases/activity-usecases";
import type { ActivityRecord, ActivityType } from "../../../core/models/activity-record";
import { ApiError } from "../../../core/models/api-error";

// Resultado de una consulta; `key` dice a cuál corresponde.
interface Result {
    key: string;
    records: ActivityRecord[] | null;
    error: string | null;
}

// `usecase` y `onUnauthorized` deben ser estables.
export const useActivities = (usecase: IListActivities, type: ActivityType, onUnauthorized: () => void) => {
    const [result, setResult] = useState<Result | null>(null);
    // Cambiar este número vuelve a consultar (botón Reintentar).
    const [attempt, setAttempt] = useState(0);
    const key = `${type}-${attempt}`;

    useEffect(() => {
        // Evita mostrar la respuesta de un tipo que ya no está elegido.
        let active = true;

        usecase.execute(type).then(
            (records) => { if (active) setResult({ key, records, error: null }) },
            (reason: unknown) => {
                if (!active) return;
                // Si la API rechaza el token, se cierra la sesión.
                if (reason instanceof ApiError && reason.reason === "unauthorized") return onUnauthorized();
                setResult({ key, records: null, error: reason instanceof ApiError ? reason.message : "Error inesperado" });
            },
        );

        return () => { active = false };
    }, [key, type, usecase, onUnauthorized]);

    const reload = useCallback(() => setAttempt((value) => value + 1), []);
    // Mientras no llegue la respuesta de esta consulta, se está cargando.
    const current = result?.key === key ? result : null;

    return { records: current?.records ?? null, loading: current == null, error: current?.error ?? null, reload };
};
