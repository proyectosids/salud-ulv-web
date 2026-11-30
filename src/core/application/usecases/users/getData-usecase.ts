import type { UserData } from "../../../models/user-data";
import type { IUserRepo } from "../../repos/user-repo";
import type { IGetUserData } from "../../repos/usecases/user-usecases";

// Caso de uso (UC-202): obtener los datos de una sola persona.
export class GetUserDataUseCase implements IGetUserData {
    private readonly repo: IUserRepo;

    constructor(repo: IUserRepo) { this.repo = repo }

    execute(userCode: string): Promise<UserData> {
        return this.repo.getData(userCode);
    }
}
