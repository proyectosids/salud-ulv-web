import type { ActivityGroup, GroupMembership } from "../../../models/group-membership";

// Consultar a qué grupos pertenece cada persona.
export interface IListMemberships {
    execute(): Promise<GroupMembership[]>;
}

// Consultar los grupos de actividad.
export interface IListActivityGroups {
    execute(): Promise<ActivityGroup[]>;
}
