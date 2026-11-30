import { RegisterError } from "../../../models/register-error";
import type { IRegisterRepo } from "../../repos/register-repo";
import type { IVerifyCode } from "../../repos/usecases/auth-usecases";
import { CODE_LENGTH } from "./registrationRules";

// UC-001: comprueba el código y entrega la constancia de verificación.
export class VerifyCodeUseCase implements IVerifyCode {
    private readonly repo: IRegisterRepo;

    constructor(repo: IRegisterRepo) {
        this.repo = repo;
    }

    async execute(email: string, code: string): Promise<string> {
        const digits = code.trim();
        if (!new RegExp(`^\\d{${CODE_LENGTH}}$`).test(digits)) {
            throw new RegisterError("code", `Ingresa el código de ${CODE_LENGTH} dígitos.`);
        }

        const token = await this.repo.verifyCode(email.trim(), digits);
        if (token == null) {
            throw new RegisterError("code", "El código es incorrecto o ya venció. Puedes pedir uno nuevo.");
        }
        return token;
    }
}
