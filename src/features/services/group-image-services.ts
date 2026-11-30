import type { IGroupImageRepo } from "../../core/application/repos/group-image-repo";
import { ApiError } from "../../core/models/api-error";
import type { GroupImage, GroupImageTarget } from "../../core/models/group-image";
import { accessEvents } from "./access-events";

const uri = import.meta.env.VITE_API_URI;
// Subir una imagen puede tardar más que una consulta.
const TIMEOUT_MS = 20_000;

const path = ({ kind, id }: GroupImageTarget) => `${kind}/${id}`;

// UC-503: implementación de IGroupImageRepo contra la API.
export class GroupImageRepo implements IGroupImageRepo {
    // De dónde sacar el token (la sesión guardada).
    private readonly getToken: () => string | null;

    constructor(getToken: () => string | null) { this.getToken = getToken }

    // GET /admin/groups/images.
    async listImages(): Promise<GroupImage[]> {
        const response = await this.send("/admin/groups/images");
        const body = (await response.json().catch(() => null)) as { data?: unknown } | null;
        if (!Array.isArray(body?.data)) throw new ApiError("server", "El servidor no pudo completar la consulta.");
        return body.data as GroupImage[];
    }

    // GET /groups/images/:kind/:id (la imagen necesita la sesión).
    async getImage(target: GroupImageTarget): Promise<Blob> {
        const response = await this.send(`/groups/images/${path(target)}`);
        return response.blob();
    }

    // PUT /admin/groups/images/:kind/:id con el JPG como cuerpo.
    async saveImage(target: GroupImageTarget, image: Blob): Promise<void> {
        await this.send(`/admin/groups/images/${path(target)}`, {
            method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: image,
        });
    }

    // DELETE /admin/groups/images/:kind/:id.
    async removeImage(target: GroupImageTarget): Promise<void> {
        await this.send(`/admin/groups/images/${path(target)}`, { method: "DELETE" });
    }

    private async send(
        url: string,
        init: { method?: string; headers?: Record<string, string>; body?: Blob } = {},
    ): Promise<Response> {
        const token = this.getToken();
        if (token == null) throw new ApiError("unauthorized", "Tu sesión terminó.");

        let response: Response;
        try {
            response = await fetch(`${uri}${url}`, {
                ...init,
                headers: { ...init.headers, Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
        } catch {
            throw new ApiError("network", "No fue posible conectar con el servidor.");
        }

        // 401 = sesión inválida; 403 = sin permiso.
        if (response.status === 401) throw new ApiError("unauthorized", "Tu sesión terminó.");
        if (response.status === 403) {
            accessEvents.forbidden();
            throw new ApiError("forbidden", "Tu cuenta no tiene permiso para esta acción.");
        }
        if (response.status === 404) throw new ApiError("not-found", "No se encontró el grupo o su imagen.");
        if (response.status === 413) throw new ApiError("server", "La imagen pesa demasiado.");
        if (!response.ok) throw new ApiError("server", "El servidor no pudo completar la acción.");

        return response;
    }
}
