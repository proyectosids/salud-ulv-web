import type { IAuthRepo } from "../../core/application/repos/auth-repo";
import { AuthError } from "../../core/models/auth-error";
import { retryMessage } from "./retry-message";

// Dirección de la API, tomada de VITE_API_URI.
const uri = import.meta.env.VITE_API_URI;
// Tope para no dejar el formulario esperando indefinidamente.
const TIMEOUT_MS = 10_000;

// Implementación de IAuthRepo contra la API.
export class AuthRepo implements IAuthRepo {

    async login(input: string, password: string): Promise<string> {
        // Envía las credenciales a POST /auth/login.
        let response: Response;
        try {
            response = await fetch(`${uri}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ input, password }),
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        } catch {
            throw new AuthError("network", "No fue posible conectar con el servidor. Intenta de nuevo.");
        }

        // Cada respuesta de error se convierte en un mensaje claro.
        // 429: la API limita los intentos fallidos.
        if (response.status === 429) {
            throw new AuthError("server", await retryMessage(response, "Demasiados intentos fallidos."));
        }
        if (response.status === 400 || response.status === 401) {
            throw new AuthError("credentials", "Credenciales inválidas.");
        }
        if (response.status === 403) {
            throw new AuthError("forbidden", "Tu cuenta no tiene acceso al panel administrativo.");
        }

        // La respuesta correcta trae el token.
        const body = (await response.json().catch(() => null)) as { token?: unknown } | null;
        if (!response.ok || typeof body?.token !== "string") {
            throw new AuthError("server", "El servidor no pudo iniciar la sesión. Intenta más tarde.");
        }

        return body.token;
    }
}
