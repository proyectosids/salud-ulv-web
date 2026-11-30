import type { IActivityRepo } from "../../core/application/repos/activity-repo";
import type { ActivityRecord, ActivityType } from "../../core/models/activity-record";
import { ApiError } from "../../core/models/api-error";
import { accessEvents } from "./access-events";

const uri = import.meta.env.VITE_API_URI;
// Tiempo máximo de espera de cada consulta.
const TIMEOUT_MS = 10_000;

// Implementación de IActivityRepo contra la API.
export class ActivityRepo implements IActivityRepo {
    // De dónde sacar el token (la sesión guardada).
    private readonly getToken: () => string | null;

    constructor(getToken: () => string | null) { this.getToken = getToken }

    // GET /admin/activities/{walk|running|cycling}.
    async listByType(type: ActivityType): Promise<ActivityRecord[]> {
        const token = this.getToken();
        if (token == null) throw new ApiError("unauthorized", "Tu sesión terminó.");

        let response: Response;
        try {
            response = await fetch(`${uri}/admin/activities/${type}`, {
                headers: { Authorization: `Bearer ${token}` },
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

        // La API responde { message, data }.
        const body = (await response.json().catch(() => null)) as { data?: unknown } | null;
        if (!response.ok || !Array.isArray(body?.data)) {
            throw new ApiError("server", "El servidor no pudo completar la consulta.");
        }

        return body.data as ActivityRecord[];
    }
}
