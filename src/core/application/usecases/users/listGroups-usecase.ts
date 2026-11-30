import type { Group } from "../../../models/group";
import type { IUserRepo } from "../../repos/user-repo";
import type { IListGroups } from "../../repos/usecases/user-usecases";

// Caso de uso: obtener el árbol de grupos.
export class ListGroupsUseCase implements IListGroups {
    private readonly repo: IUserRepo;

    constructor(repo: IUserRepo) { this.repo = repo }

    execute(): Promise<Group[]> {
        return this.repo.listGroups();
    }
}
