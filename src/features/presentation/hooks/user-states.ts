// user-states.ts
import { useCallback, useEffect, useState } from "react";
import type { IGetUserData, IListAllUsers, IListGroups, ISetAdmin } from "../../../core/application/repos/usecases/user-usecases";
import { ApiError } from "../../../core/models/api-error";
import type { Group } from "../../../core/models/group";
import type { UserData } from "../../../core/models/user-data";
import type { UserRecord } from "../../../core/models/user-record";

// Lo que la pantalla de usuarios necesita saber.
interface UsersState {
    users: UserRecord[] | null;
    groups: Group[] | null;
    loading: boolean;
    error: string | null;
    groupsError: string | null;
}

interface UserUseCases {
    listUsers: IListAllUsers;
    listGroups: IListGroups;
}

// Estado al empezar (cargando).
const initial: UsersState = { users: null, groups: null, loading: true, error: null, groupsError: null };

// Texto a mostrar según el error.
const message = (reason: unknown) => (reason instanceof ApiError ? reason.message : "Error inesperado");

// `usecases` y `onUnauthorized` deben ser estables.
export const useUsers = (usecases: UserUseCases, onUnauthorized: () => void) => {
    const [state, setState] = useState<UsersState>(initial);
    // Cambiar este número vuelve a consultar (botón Reintentar).
    const [attempt, setAttempt] = useState(0);

    // Pide usuarios y grupos a la vez; si uno falla, el otro se muestra igual.
    useEffect(() => {
        // Evita actualizar la pantalla si ya se cerró.
        let active = true;

        Promise.allSettled([usecases.listUsers.execute(), usecases.listGroups.execute()])
            .then(([users, groups]) => {
                if (!active) return;

                // Si la API rechaza el token, se cierra la sesión.
                const expired = [users, groups].some((result) =>
                    result.status === "rejected"
                    && result.reason instanceof ApiError
                    && result.reason.reason === "unauthorized");
                if (expired) return onUnauthorized();

                setState({
                    users: users.status === "fulfilled" ? users.value : null,
                    groups: groups.status === "fulfilled" ? groups.value : null,
                    loading: false,
                    error: users.status === "rejected" ? message(users.reason) : null,
                    groupsError: groups.status === "rejected" ? message(groups.reason) : null,
                });
            });

        return () => { active = false };
    }, [attempt, usecases, onUnauthorized]);

    // Reintenta la consulta.
    const reload = useCallback(() => {
        setState(initial);
        setAttempt((value) => value + 1);
    }, []);

    return { ...state, reload };
};

// UC-202: datos de una persona. `usecase` y `onUnauthorized` deben ser estables.
export const useUserData = (usecase: IGetUserData, userCode: string, onUnauthorized: () => void) => {
    // `key` dice a qué consulta corresponde el resultado guardado.
    const [result, setResult] = useState<{ key: string; data: UserData | null; error: ApiError | null } | null>(null);
    const [attempt, setAttempt] = useState(0);
    const key = `${userCode}-${attempt}`;

    useEffect(() => {
        // Evita mostrar a una persona que ya no está elegida.
        let active = true;

        usecase.execute(userCode).then(
            (data) => { if (active) setResult({ key, data, error: null }) },
            (reason: unknown) => {
                if (!active) return;
                // Si la API rechaza el token, se cierra la sesión.
                if (reason instanceof ApiError && reason.reason === "unauthorized") return onUnauthorized();
                const error = reason instanceof ApiError ? reason : new ApiError("server", "Error inesperado");
                setResult({ key, data: null, error });
            },
        );

        return () => { active = false };
    }, [key, userCode, usecase, onUnauthorized]);

    const reload = useCallback(() => setAttempt((value) => value + 1), []);
    const current = result?.key === key ? result : null;

    return { data: current?.data ?? null, loading: current == null, error: current?.error ?? null, reload };
};

// UC-003: cambiar el rol de una persona. `change` indica si se guardó.
export const useAdminRole = (usecase: ISetAdmin, userCode: string, initialAdmin: boolean, onUnauthorized: () => void) => {
    const [admin, setAdmin] = useState(initialAdmin);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState("");

    const change = useCallback(async (next: boolean) => {
        setSaving(true);
        setError(null);
        try {
            await usecase.execute(userCode, next);
            setAdmin(next);
            setDone(next ? "Se dio el rol de administrador." : "Se quitó el rol de administrador.");
            return true;
        } catch (reason) {
            if (reason instanceof ApiError && reason.reason === "unauthorized") onUnauthorized();
            else setError(message(reason));
            return false;
        } finally {
            setSaving(false);
        }
    }, [usecase, userCode, onUnauthorized]);

    // Al abrir de nuevo la confirmación se limpian los avisos anteriores.
    const reset = useCallback(() => {
        setError(null);
        setDone("");
    }, []);

    return { admin, saving, error, done, change, reset };
};
