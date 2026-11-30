import type { ActivityGroup } from "../../../models/group-membership";
import type { IGroupRepo } from "../../repos/group-repo";
import type { IListActivityGroups } from "../../repos/usecases/group-usecases";

// Caso de uso: obtener los grupos de actividad.
export class ListActivityGroupsUseCase implements IListActivityGroups {
    private readonly repo: IGroupRepo;

    constructor(repo: IGroupRepo) { this.repo = repo }

    execute(): Promise<ActivityGroup[]> {
        return this.repo.listActivityGroups();
    }
}
