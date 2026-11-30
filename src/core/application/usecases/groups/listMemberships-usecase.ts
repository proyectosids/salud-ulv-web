import type { GroupMembership } from "../../../models/group-membership";
import type { IGroupRepo } from "../../repos/group-repo";
import type { IListMemberships } from "../../repos/usecases/group-usecases";

// Caso de uso: obtener los integrantes de los grupos.
export class ListMembershipsUseCase implements IListMemberships {
    private readonly repo: IGroupRepo;

    constructor(repo: IGroupRepo) { this.repo = repo }

    execute(): Promise<GroupMembership[]> {
        return this.repo.listMemberships();
    }
}
