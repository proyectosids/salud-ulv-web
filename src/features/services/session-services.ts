import type { ISessionRepo } from "../../core/application/repos/session-repo";
import type { StoredSession } from "../../core/models/session";

// UC-002: sessionStorage sobrevive a recargar y se borra al cerrar la pestaña.
// Es legible por cualquier script de la página; puede cambiarse por algo más
// seguro (p. ej. cookie HttpOnly emitida por la API) implementando ISessionRepo.
// Nombre con el que se guarda en el navegador.
const KEY = "salud_ulv.session";

export class SessionStorageRepo implements ISessionRepo {

    read(): StoredSession | null {
        try {
            // Si lo guardado está incompleto o dañado se trata como sin sesión.
            const value = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<StoredSession> | null;
            if (typeof value?.token !== "string" || typeof value.lastActivityAt !== "number") return null;

            return { token: value.token, lastActivityAt: value.lastActivityAt };
        } catch {
            return null;
        }
    }

    write(session: StoredSession): void {
        sessionStorage.setItem(KEY, JSON.stringify(session));
    }

    clear(): void {
        sessionStorage.removeItem(KEY);
    }
}
