import { RegisterError } from "../../../models/register-error";
import type { Credentials, Profile } from "../../../models/registration";
import type { IRegisterRepo } from "../../repos/register-repo";
import type { IRegisterAccount } from "../../repos/usecases/auth-usecases";
import { cleanCredentials, cleanProfile, profileProblem } from "./registrationRules";

// Identificador de la cuenta, en mayúsculas como el de la app.
// crypto.randomUUID solo existe en https o localhost; por eso el respaldo.
function newUUID(): string {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID().toUpperCase();

    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`.toUpperCase();
}

// UC-001: arma la cuenta de miembro y la registra. El rol lo decide la API.
export class RegisterAccountUseCase implements IRegisterAccount {
    private readonly repo: IRegisterRepo;

    constructor(repo: IRegisterRepo) {
        this.repo = repo;
    }

    async execute(credentials: Credentials, profile: Profile, verificationToken: string): Promise<void> {
        const problem = profileProblem(profile);
        if (problem) throw new RegisterError("invalid", problem);

        const { userCode, email, password } = cleanCredentials(credentials);
        const { firstname, surname, lastname, typeID } = cleanProfile(profile);

        await this.repo.register({
            user: {
                userUUID: newUUID(),
                userCode,
                firstname,
                surname,
                lastname,
                email,
                createdAt: new Date().toISOString(),
            },
            password,
            typeID,
            verificationToken,
        });
    }
}
