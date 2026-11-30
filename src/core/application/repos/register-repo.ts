import type { NewAccount } from "../../models/registration";

// UC-001: contrato del registro; lo implementa features/services/register-services.
export interface IRegisterRepo {
    accountExists(userCode: string, email: string): Promise<boolean>;
    sendCode(email: string): Promise<void>;
    // Devuelve la constancia de verificación, o null si el código no es correcto.
    verifyCode(email: string, code: string): Promise<string | null>;
    register(account: NewAccount): Promise<void>;
}
