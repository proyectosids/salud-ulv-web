import type { IGroupRepo } from "../../core/application/repos/group-repo";
import { ApiError } from "../../core/models/api-error";
import type { ActivityGroup, GroupMembership } from "../../core/models/group-membership";
import { accessEvents } from "./access-events";

const uri = import.meta.env.VITE_API_URI;
// Tiempo máximo de espera de cada consulta.
const TIMEOUT_MS = 10_000;

// UC-501: implementación de IGroupRepo contra la API.
export class GroupRepo implements IGroupRepo {
    // De dónde sacar el token (la sesión guardada).
    private readonly getToken: () => string | null;

    constructor(getToken: () => string | null) { this.getToken = getToken }

    // GET /admin/groups/memberships.
    listMemberships(): Promise<GroupMembership[]> {
        return this.get<GroupMembership>("/admin/groups/memberships");
    }

    // GET /groups/activity.
    listActivityGroups(): Promise<ActivityGroup[]> {
        return this.get<ActivityGroup>("/groups/activity");
    }

    // La API responde { message, data }.
    private async get<T>(path: string): Promise<T[]> {
        const token = this.getToken();
        if (token == null) throw new ApiError("unauthorized", "Tu sesión terminó.");

        let response: Response;
        try {
            response = await fetch(`${uri}${path}`, {
                headers: { Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        } catch {
            throw new ApiError("network", "No fue posible conectar con el servidor.");
        }

        // 401 = sesión inválida; 403 = sin permiso.
        if (response.status === 401) throw new ApiError("unauthorized", "Tu sesión terminó.");
        if (response.status === 403) {
            if (path.startsWith("/admin")) accessEvents.forbidden();
            throw new ApiError("forbidden", "Tu cuenta no tiene permiso para esta consulta.");
        }

        const body = (await response.json().catch(() => null)) as { data?: unknown } | null;
        if (!response.ok || !Array.isArray(body?.data)) {
            throw new ApiError("server", "El servidor no pudo completar la consulta.");
        }

        return body.data as T[];
    }
}
