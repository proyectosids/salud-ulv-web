// UC-501: contrato de las consultas de grupos.
import type { ActivityGroup, GroupMembership } from "../../models/group-membership";

export interface IGroupRepo {
    // A qué grupos pertenece cada persona.
    listMemberships(): Promise<GroupMembership[]>;
    // Grupos de actividad (caminata, running, ciclismo).
    listActivityGroups(): Promise<ActivityGroup[]>;
}
