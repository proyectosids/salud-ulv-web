import type { IUserRepo } from "../../core/application/repos/user-repo";
import { ApiError } from "../../core/models/api-error";
import type { Group } from "../../core/models/group";
import type { UserData } from "../../core/models/user-data";
import type { UserRecord } from "../../core/models/user-record";
import { accessEvents } from "./access-events";

const uri = import.meta.env.VITE_API_URI;
// Tiempo máximo de espera de cada consulta.
const TIMEOUT_MS = 10_000;

// Implementación de IUserRepo contra la API.
export class UserRepo implements IUserRepo {
    // De dónde sacar el token (la sesión guardada).
    private readonly getToken: () => string | null;

    constructor(getToken: () => string | null) { this.getToken = getToken }

    // GET /admin/users.
    listAll(): Promise<UserRecord[]> {
        return this.get<UserRecord>("/admin/users");
    }

    // Árbol completo (organigrama), con la jerarquía real de cada grupo.
    listGroups(): Promise<Group[]> {
        return this.get<Group>("/admin/groups");
    }

    // UC-202: POST /admin/users/detail. La matrícula va en el cuerpo, no en la dirección.
    async getData(userCode: string): Promise<UserData> {
        const response = await this.send("/admin/users/detail", {
            method: "POST",
            body: JSON.stringify({ userCode }),
        });
        const body = (await response.json().catch(() => null)) as { data?: UserData; error?: string } | null;

        // Un 404 de otro tipo (API sin actualizar) se trata como fallo del servidor.
        if (response.status === 404 && body?.error === "User not found") {
            throw new ApiError("not-found", "El usuario no existe.");
        }
        if (!response.ok || !body?.data?.user) {
            throw new ApiError("server", "El servidor no pudo completar la consulta.");
        }

        return body.data;
    }

    // UC-003: POST /admin/users/role. Quién hace el cambio lo saca la API del token.
    async setAdmin(userCode: string, admin: boolean): Promise<void> {
        const response = await this.send("/admin/users/role", {
            method: "POST",
            body: JSON.stringify({ userCode, admin }),
        });
        if (response.ok) return;

        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        if (response.status === 404 && body?.error === "User not found") {
            throw new ApiError("not-found", "El usuario no existe.");
        }
        if (response.status === 409) {
            throw new ApiError("server", body?.error === "Last administrator"
                ? "Siempre debe haber al menos un administrador."
                : "No puedes quitarte el rol de administrador.");
        }
        throw new ApiError("server", "El servidor no pudo guardar el cambio.");
    }

    // Consulta de una lista: la API responde { message, data }.
    private async get<T>(path: string): Promise<T[]> {
        const response = await this.send(path);
        const body = (await response.json().catch(() => null)) as { data?: unknown } | null;
        if (!response.ok || !Array.isArray(body?.data)) {
            throw new ApiError("server", "El servidor no pudo completar la consulta.");
        }

        return body.data as T[];
    }

    // Petición protegida: envía el token y traduce los errores comunes.
    private async send(path: string, init: { method?: string; body?: string } = {}): Promise<Response> {
        const token = this.getToken();
        if (token == null) throw new ApiError("unauthorized", "Tu sesión terminó.");

        let response: Response;
        try {
            response = await fetch(`${uri}${path}`, {
                ...init,
                headers: {
                    Authorization: `Bearer ${token}`,
                    ...(init.body ? { "Content-Type": "application/json" } : {}),
                },
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        } catch {
            throw new ApiError("network", "No fue posible conectar con el servidor.");
        }

        // 401 = sesión inválida; 403 = sin permiso.
        if (response.status === 401) throw new ApiError("unauthorized", "Tu sesión terminó.");
        if (response.status === 403) {
            accessEvents.forbidden();
            throw new ApiError("forbidden", "Tu cuenta no tiene permiso para esta consulta.");
        }

        return response;
    }
}
