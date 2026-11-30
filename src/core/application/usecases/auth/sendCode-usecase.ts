import type { IRegisterRepo } from "../../repos/register-repo";
import type { ISendCode } from "../../repos/usecases/auth-usecases";

// UC-001: envía el código de verificación al correo.
export class SendCodeUseCase implements ISendCode {
    private readonly repo: IRegisterRepo;

    constructor(repo: IRegisterRepo) {
        this.repo = repo;
    }

    execute(email: string): Promise<void> {
        return this.repo.sendCode(email.trim());
    }
}
