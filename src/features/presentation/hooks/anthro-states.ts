// anthro-states.ts
// UC-301: el hook se llama useAnthro (los hooks empiezan por "use"), carga los
// registros y el árbol de grupos, y cierra la sesión si el token ya no vale.
import { useCallback, useEffect, useState } from "react";
import type { Anthropometric } from "../../../core/models/anthropometric";
import type { IListAllAnthropometrics } from "../../../core/application/repos/usecases/anthro-usecases";
import type { IListGroups } from "../../../core/application/repos/usecases/user-usecases";
import { ApiError } from "../../../core/models/api-error";
import type { Group } from "../../../core/models/group";

interface AnthroState {
    anthroList: Anthropometric[] | null;
    groups: Group[] | null;
    loading: boolean;
    error: string | null;
    groupsError: string | null;
}

interface AnthroUseCases {
    listAll: IListAllAnthropometrics;
    listGroups: IListGroups;
}

const initial: AnthroState = { anthroList: null, groups: null, loading: true, error: null, groupsError: null };

const message = (reason: unknown) => (reason instanceof ApiError ? reason.message : "Error inesperado");

// `usecases` y `onUnauthorized` deben ser estables.
export const useAnthro = (usecases: AnthroUseCases, onUnauthorized: () => void) => {
    const [state, setState] = useState<AnthroState>(initial);
    // Cambiar este número vuelve a consultar (botón Reintentar).
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;

        Promise.allSettled([usecases.listAll.execute(), usecases.listGroups.execute()])
            .then(([records, groups]) => {
                if (!active) return;

                const expired = [records, groups].some((result) =>
                    result.status === "rejected"
                    && result.reason instanceof ApiError
                    && result.reason.reason === "unauthorized");
                if (expired) return onUnauthorized();

                setState({
                    anthroList: records.status === "fulfilled" ? records.value : null,
                    groups: groups.status === "fulfilled" ? groups.value : null,
                    loading: false,
                    error: records.status === "rejected" ? message(records.reason) : null,
                    groupsError: groups.status === "rejected" ? message(groups.reason) : null,
                });
            });

        return () => { active = false };
    }, [attempt, usecases, onUnauthorized]);

    const reload = useCallback(() => {
        setState(initial);
        setAttempt((value) => value + 1);
    }, []);

    return { ...state, reload };
};
