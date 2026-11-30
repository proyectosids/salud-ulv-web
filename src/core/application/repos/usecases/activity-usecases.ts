import type { ActivityRecord, ActivityType } from "../../../models/activity-record";

// Consultar las actividades de un tipo.
export interface IListActivities {
    execute(type: ActivityType): Promise<ActivityRecord[]>;
}
