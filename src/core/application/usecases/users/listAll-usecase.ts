import type { UserRecord } from "../../../models/user-record";
import type { IUserRepo } from "../../repos/user-repo";
import type { IListAllUsers } from "../../repos/usecases/user-usecases";

// Caso de uso: obtener todos los usuarios.
export class ListAllUsersUseCase implements IListAllUsers {
    private readonly repo: IUserRepo;

    constructor(repo: IUserRepo) { this.repo = repo }

    execute(): Promise<UserRecord[]> {
        return this.repo.listAll();
    }
}
