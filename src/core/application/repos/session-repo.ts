import type { StoredSession } from "../../models/session";

// Dónde se guarda la sesión. Para cambiar a un almacenamiento más seguro
// basta con otra implementación de esta interfaz.
export interface ISessionRepo {
    // Lee lo guardado (null si no hay sesión).
    read(): StoredSession | null;
    // Guarda o actualiza la sesión.
    write(session: StoredSession): void;
    // La borra.
    clear(): void;
}
