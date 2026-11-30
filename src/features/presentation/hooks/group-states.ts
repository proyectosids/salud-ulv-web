// group-states.ts (UC-501): todo lo que la sección Grupos necesita, consultado a
// la vez para que se vea en menos de 2 segundos.
import { useCallback, useEffect, useState } from "react";
import type { IListActivities } from "../../../core/application/repos/usecases/activity-usecases";
import type { IListAllAnthropometrics } from "../../../core/application/repos/usecases/anthro-usecases";
import type { IListActivityGroups, IListMemberships } from "../../../core/application/repos/usecases/group-usecases";
import type { IListAllUsers, IListGroups } from "../../../core/application/repos/usecases/user-usecases";
import { ACTIVITY_TYPES, type ActivityRecord, type ActivityType } from "../../../core/models/activity-record";
import type { Anthropometric } from "../../../core/models/anthropometric";
import { ApiError } from "../../../core/models/api-error";
import type { Group } from "../../../core/models/group";
import type { ActivityGroup, GroupMembership } from "../../../core/models/group-membership";
import type { UserRecord } from "../../../core/models/user-record";

// Lo indispensable para saber quién está en cada grupo.
export interface GroupDirectory {
    users: UserRecord[];
    groups: Group[];
    memberships: GroupMembership[];
}

// Cada parte lleva sus datos o por qué no se pudieron consultar.
export interface Part<T> {
    data: T | null;
    error: string | null;
}

interface GroupState {
    loading: boolean;
    directory: Part<GroupDirectory>;
    activityGroups: Part<ActivityGroup[]>;
    activities: Part<Record<ActivityType, ActivityRecord[]>>;
    anthro: Part<Anthropometric[]>;
}

export interface GroupUseCases {
    listUsers: IListAllUsers;
    listGroups: IListGroups;
    listMemberships: IListMemberships;
    listActivityGroups: IListActivityGroups;
    listActivities: IListActivities;
    listAnthro: IListAllAnthropometrics;
}

const empty = { data: null, error: null };
const initial: GroupState = { loading: true, directory: empty, activityGroups: empty, activities: empty, anthro: empty };

const message = (reason: unknown) => (reason instanceof ApiError ? reason.message : "Error inesperado");

// Une varias consultas: si una falla, esa parte queda con su error.
async function part<T>(request: Promise<T>): Promise<Part<T> & { reason?: unknown }> {
    try {
        return { data: await request, error: null };
    } catch (reason) {
        return { data: null, error: message(reason), reason };
    }
}

async function load(usecases: GroupUseCases) {
    const [directory, activityGroups, activities, anthro] = await Promise.all([
        part(Promise.all([
            usecases.listUsers.execute(), usecases.listGroups.execute(), usecases.listMemberships.execute(),
        ]).then(([users, groups, memberships]) => ({ users, groups, memberships }))),
        part(usecases.listActivityGroups.execute()),
        part(Promise.all(ACTIVITY_TYPES.map((type) => usecases.listActivities.execute(type)))
            .then(([walk, running, cycling]) => ({ walk, running, cycling }))),
        part(usecases.listAnthro.execute()),
    ]);
    return { directory, activityGroups, activities, anthro };
}

// `usecases` y `onUnauthorized` deben ser estables.
export const useGroupData = (usecases: GroupUseCases, onUnauthorized: () => void) => {
    const [state, setState] = useState<GroupState>(initial);
    // Cambiar este número vuelve a consultar (botón Reintentar).
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        // Evita actualizar la pantalla si ya se cerró.
        let active = true;

        load(usecases).then((parts) => {
            if (!active) return;

            // Si la API rechaza el token, se cierra la sesión.
            const expired = Object.values(parts).some((item) =>
                item.reason instanceof ApiError && item.reason.reason === "unauthorized");
            if (expired) return onUnauthorized();

            setState({ loading: false, ...parts });
        });

        return () => { active = false };
    }, [attempt, usecases, onUnauthorized]);

    const reload = useCallback(() => {
        setState(initial);
        setAttempt((value) => value + 1);
    }, []);

    return { ...state, reload };
};
