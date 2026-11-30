import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { IActivityRepo } from "../../repos/activity-repo";
import type { IListActivities } from "../../repos/usecases/activity-usecases";

// Caso de uso: obtener las actividades de un tipo.
export class ListActivitiesUseCase implements IListActivities {
    private readonly repo: IActivityRepo;

    constructor(repo: IActivityRepo) { this.repo = repo }

    execute(type: ActivityType): Promise<ActivityRecord[]> {
        return this.repo.listByType(type);
    }
}
