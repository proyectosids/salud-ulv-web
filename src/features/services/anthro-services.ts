// UC-301: consulta GET /admin/anthropometrics con el token de la sesión. Se
// corrigió la ruta (/anthro no existe), se traducen los errores y se quitaron
// los console.log con datos de salud.
import type { IAnthroRepo } from "../../core/application/repos/anthro-repo";
import type { Anthropometric } from "../../core/models/anthropometric";
import { ApiError } from "../../core/models/api-error";
import { accessEvents } from "./access-events";

const uri = import.meta.env.VITE_API_URI;
// Tiempo máximo de espera de la consulta.
const TIMEOUT_MS = 10_000;

export class AnthroRepo implements IAnthroRepo{
    // De dónde sacar el token (la sesión guardada).
    private readonly getToken: () => string | null;

    constructor(getToken: () => string | null) { this.getToken = getToken }

    async listAll(): Promise<Anthropometric[]> {
        const token = this.getToken();
        if (token == null) throw new ApiError("unauthorized", "Tu sesión terminó.");

        let response: Response;
        try {
            response = await fetch(`${uri}/admin/anthropometrics`, {
                method: "GET",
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

        return body.data as Anthropometric[];
    }

    async getAllByCodeAndField(userCode: string, field: string): Promise<Anthropometric[] | null> {
        const hello = userCode;
        const hi = field;
        if(hello == '' || hi == '') return null;
        return null;
    }

    async getAllByUserCode(userCode: string): Promise<Anthropometric[]> {
        const records = await this.listAll();
        return records.filter((record) => record.userCode === userCode);
    }
}
