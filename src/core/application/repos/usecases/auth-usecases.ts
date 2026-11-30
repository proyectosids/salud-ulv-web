// UC-001: se agregaron los casos de uso del registro (al final).
import type { Credentials, Profile } from "../../../models/registration";
import type { Session, SessionState } from "../../../models/session";

// Iniciar sesión como administrador.
export interface ILogin {
    execute(input: string, password: string): Promise<Session>;
}

// Consultar el estado de la sesión.
export interface IGetSession {
    execute(): SessionState;
}

// Reiniciar el contador de inactividad.
export interface IRenewSession {
    execute(): SessionState;
}

// Cerrar sesión.
export interface ILogout {
    execute(): void;
}

// UC-001: comprueba que la cuenta no exista (paso 1).
export interface ICheckAccount {
    execute(credentials: Credentials): Promise<void>;
}

// UC-001: enviar (o reenviar) el código al correo.
export interface ISendCode {
    execute(email: string): Promise<void>;
}

// UC-001: verificar el código; devuelve la constancia de verificación.
export interface IVerifyCode {
    execute(email: string, code: string): Promise<string>;
}

// UC-001: crear la cuenta de miembro.
export interface IRegisterAccount {
    execute(credentials: Credentials, profile: Profile, verificationToken: string): Promise<void>;
}
