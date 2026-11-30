import type { IAccountRepo } from "../../core/application/repos/account-repo";
import { AccountError } from "../../core/models/account-error";

const uri = import.meta.env.VITE_API_URI;
const TIMEOUT_MS = 10_000;

// Implementación de IAccountRepo contra la API.
export class AccountRepo implements IAccountRepo {
    // De dónde sacar el token (la sesión guardada).
    private readonly getToken: () => string | null;

    constructor(getToken: () => string | null) { this.getToken = getToken }

    // POST /auth/changePw. La autorización es la constancia del código.
    async changePassword(email: string, newPassword: string, verificationToken: string): Promise<void> {
        const response = await this.send("/auth/changePw", "POST", { email, newPassword, verificationToken });
        if (response.ok) return;

        if (response.status === 403) {
            throw new AccountError("expired", "La verificación venció. Pide un código nuevo.");
        }
        if (response.status === 400) {
            throw new AccountError("invalid", "El servidor no aceptó la contraseña. Revísala.");
        }
        throw new AccountError("server", "No se pudo cambiar la contraseña. Intenta de nuevo.");
    }

    // DELETE /auth/deleteAcc. Solo permite eliminar la cuenta del token.
    async deleteAccount(email: string): Promise<void> {
        const response = await this.send("/auth/deleteAcc", "DELETE", { email });
        if (response.ok) return;

        if (response.status === 409) {
            throw new AccountError("last-admin",
                "Eres la única cuenta administradora. Da el rol a otra persona antes de eliminarla.");
        }
        if (response.status === 401 || response.status === 403) {
            throw new AccountError("unauthorized", "Tu sesión ya no es válida.");
        }
        throw new AccountError("server", "No se pudo eliminar la cuenta. Intenta de nuevo.");
    }

    private async send(path: string, method: "POST" | "DELETE", data: object): Promise<Response> {
        const token = this.getToken();
        try {
            return await fetch(`${uri}${path}`, {
                method,
                headers: {
                    "Content-Type": "application/json",
                    ...(token != null && { Authorization: `Bearer ${token}` }),
                },
                body: JSON.stringify(data),
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        } catch {
            throw new AccountError("network", "No fue posible conectar con el servidor. Intenta de nuevo.");
        }
    }
}
