import { AccountError } from "../../../models/account-error";
import type { IAccountRepo } from "../../repos/account-repo";
import type { IChangePassword } from "../../repos/usecases/account-usecases";
import { FIELD_LIMITS, passwordRequirements } from "../auth/registrationRules";

// Perfil: mismos requisitos de contraseña que al registrarse.
export class ChangePasswordUseCase implements IChangePassword {
    private readonly repo: IAccountRepo;

    constructor(repo: IAccountRepo) {
        this.repo = repo;
    }

    async execute(email: string, password: string, confirmation: string, verificationToken: string): Promise<void> {
        // Se recortan las orillas, igual que al iniciar sesión.
        const next = password.trim();

        const missing = passwordRequirements(next).filter((requirement) => !requirement.met);
        if (missing.length > 0) {
            const list = missing.map((requirement) => requirement.label.toLowerCase()).join(", ");
            throw new AccountError("invalid", `A la contraseña le falta: ${list}.`);
        }
        if (next.length > FIELD_LIMITS.password) {
            throw new AccountError("invalid", "La contraseña es demasiado larga.");
        }
        if (next !== confirmation.trim()) throw new AccountError("invalid", "Las contraseñas no coinciden.");

        await this.repo.changePassword(email, next, verificationToken);
    }
}
