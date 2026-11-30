// Perfil: motivos por los que no se completa una acción sobre la propia cuenta.
export type AccountErrorReason =
    | "invalid"       // la contraseña no cumple los requisitos
    | "expired"       // la verificación del correo venció
    | "last-admin"    // es la única cuenta administradora
    | "unauthorized"  // la sesión ya no vale
    | "network"
    | "server";

export class AccountError extends Error {
    readonly reason: AccountErrorReason;

    constructor(reason: AccountErrorReason, message: string) {
        super(message);
        this.name = "AccountError";
        this.reason = reason;
    }
}
