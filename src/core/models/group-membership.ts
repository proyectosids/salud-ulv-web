// UC-501: a qué grupos pertenece cada persona (GET /admin/groups/memberships) y
// los grupos de actividad (GET /groups/activity).
import type { ActivityType } from "./activity-record";
import type { UserRecord } from "./user-record";

export interface GroupMembership {
    userCode: string;
    // Grupo ULV y desde cuándo (null = sin fecha: cuenta todo su historial).
    groupID: number | null;
    groupSince: string | null;
    // Grupo de actividad y desde cuándo.
    activityGroupID: number | null;
    activityGroupSince: string | null;
}

export interface ActivityGroup {
    activityGroupID: number;
    name: string;
    description: string;
    // La única actividad que cuenta en este grupo.
    activityType: ActivityType;
}

// Integrante del grupo consultado: sus datos de usuario y desde cuándo cuenta.
export interface GroupMember extends UserRecord {
    since: string | null;
}
