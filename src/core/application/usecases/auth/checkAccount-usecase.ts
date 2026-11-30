import { RegisterError } from "../../../models/register-error";
import type { Credentials } from "../../../models/registration";
import type { IRegisterRepo } from "../../repos/register-repo";
import type { ICheckAccount } from "../../repos/usecases/auth-usecases";
import { cleanCredentials, credentialsProblem } from "./registrationRules";

// UC-001: valida el paso 1 y comprueba que no exista la cuenta.
export class CheckAccountUseCase implements ICheckAccount {
    private readonly repo: IRegisterRepo;

    constructor(repo: IRegisterRepo) {
        this.repo = repo;
    }

    async execute(credentials: Credentials): Promise<void> {
        const problem = credentialsProblem(credentials);
        if (problem) throw new RegisterError("invalid", problem);

        const { userCode, email } = cleanCredentials(credentials);
        if (await this.repo.accountExists(userCode, email)) {
            throw new RegisterError("exists", "Ya existe una cuenta con esa matrícula o correo.");
        }
    }
}
