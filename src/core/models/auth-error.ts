// UC-002: motivos por los que no se autentica al administrador.
export type AuthErrorReason = "credentials" | "forbidden" | "network" | "server";

// Error de inicio de sesión: `reason` dice la causa y `message` se muestra en pantalla.
export class AuthError extends Error {
    readonly reason: AuthErrorReason;

    constructor(reason: AuthErrorReason, message: string) {
        super(message);
        this.name = "AuthError";
        this.reason = reason;
    }
}
