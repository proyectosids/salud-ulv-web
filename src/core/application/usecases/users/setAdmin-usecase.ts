import type { IUserRepo } from "../../repos/user-repo";
import type { ISetAdmin } from "../../repos/usecases/user-usecases";

// Caso de uso (UC-003): dar o quitar el rol de administrador.
export class SetAdminUseCase implements ISetAdmin {
    private readonly repo: IUserRepo;

    constructor(repo: IUserRepo) { this.repo = repo }

    execute(userCode: string, admin: boolean): Promise<void> {
        return this.repo.setAdmin(userCode, admin);
    }
}
