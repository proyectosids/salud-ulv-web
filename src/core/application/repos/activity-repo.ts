import type { ActivityRecord, ActivityType } from "../../models/activity-record";

// Contrato de la consulta de actividades; lo implementa features/services/activity-services.
export interface IActivityRepo {
    // Todas las actividades de un tipo.
    listByType(type: ActivityType): Promise<ActivityRecord[]>;
}
