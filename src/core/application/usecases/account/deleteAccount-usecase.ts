import { AccountError } from "../../../models/account-error";
import type { IAccountRepo } from "../../repos/account-repo";
import type { IDeleteAccount } from "../../repos/usecases/account-usecases";

// Perfil: solo elimina si se escribió el correo de la cuenta.
export class DeleteAccountUseCase implements IDeleteAccount {
    private readonly repo: IAccountRepo;

    constructor(repo: IAccountRepo) {
        this.repo = repo;
    }

    async execute(email: string, confirmation: string): Promise<void> {
        if (confirmation.trim().toLowerCase() !== email.toLowerCase()) {
            throw new AccountError("invalid", "El correo escrito no es el de tu cuenta.");
        }

        // La API compara el correo con el del token: va tal como está en la sesión.
        await this.repo.deleteAccount(email);
    }
}
