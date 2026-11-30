import type { IRegisterRepo } from "../../core/application/repos/register-repo";
import { RegisterError } from "../../core/models/register-error";
import type { NewAccount } from "../../core/models/registration";
import { retryMessage } from "./retry-message";

// Dirección de la API, tomada de VITE_API_URI.
const uri = import.meta.env.VITE_API_URI;
// El envío del correo puede tardar hasta ~12 s en la API.
const TIMEOUT_MS = 15_000;

// Nombres de los datos, para decir cuál se debe acortar.
const FIELD_NAMES: Record<string, string> = {
    userCode: "La matrícula o código",
    email: "El correo",
    firstname: "El nombre",
    surname: "El apellido paterno",
    lastname: "El apellido materno",
};

// Todas las peticiones del registro son POST con JSON y sin sesión.
async function post(path: string, data: object): Promise<Response> {
    try {
        return await fetch(`${uri}/auth/${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch {
        throw new RegisterError("network", "No fue posible conectar con el servidor. Intenta de nuevo.");
    }
}

// Implementación de IRegisterRepo contra la API.
export class RegisterRepo implements IRegisterRepo {

    // POST /auth/user/exists: 200 si existe, 404 si no.
    async accountExists(userCode: string, email: string): Promise<boolean> {
        const response = await post("user/exists", { userCode, email });

        if (response.status === 200) return true;
        if (response.status === 404) return false;
        if (response.status === 400) {
            throw new RegisterError("invalid", "Revisa la matrícula y el correo.");
        }
        throw new RegisterError("server", "El servidor no pudo revisar tus datos. Intenta más tarde.");
    }

    // POST /auth/otp/send
    async sendCode(email: string): Promise<void> {
        const response = await post("otp/send", { email });
        if (response.ok) return;

        if (response.status === 429) {
            throw new RegisterError("server", await retryMessage(response, "Pediste demasiados códigos."));
        }
        if (response.status === 400) {
            throw new RegisterError("invalid", "El correo no es válido. Revísalo.");
        }
        throw new RegisterError("server", "No se pudo enviar el código. Intenta de nuevo en unos minutos.");
    }

    // POST /auth/otp/verify
    async verifyCode(email: string, code: string): Promise<string | null> {
        const response = await post("otp/verify", { email, otp: code });
        if (response.status === 429) {
            throw new RegisterError("server", await retryMessage(response, "Hiciste demasiados intentos."));
        }
        if ([400, 401, 409].includes(response.status)) return null;

        const body = (await response.json().catch(() => null)) as { verificationToken?: unknown } | null;
        if (!response.ok || typeof body?.verificationToken !== "string") {
            throw new RegisterError("server", "No se pudo verificar el código. Intenta de nuevo.");
        }
        return body.verificationToken;
    }

    // POST /auth/register
    async register(account: NewAccount): Promise<void> {
        const response = await post("register", account);
        if (response.status === 201) return;

        if (response.status === 403) {
            throw new RegisterError("expired", "La verificación del correo venció. Pide un código nuevo.");
        }
        if (response.status === 409) {
            throw new RegisterError("exists", "Ya existe una cuenta con esa matrícula o correo.");
        }
        if (response.status === 400) {
            const body = (await response.json().catch(() => null)) as { field?: unknown; maxLength?: unknown } | null;
            const field = typeof body?.field === "string" ? body.field : undefined;
            const name = field ? FIELD_NAMES[field] : undefined;
            const limit = typeof body?.maxLength === "number" ? ` (máximo ${body.maxLength} caracteres)` : "";

            throw new RegisterError(
                "invalid",
                name ? `${name} es demasiado largo${limit}.` : "Revisa los datos ingresados e intenta de nuevo.",
                field,
            );
        }
        throw new RegisterError("server", "No fue posible crear la cuenta. Intenta más tarde.");
    }
}
