// UC-002: reglas de la sesión del panel.
import type { Session } from "../../../models/session";
import type { User } from "../../../models/user";

// Perfil: el tiempo de inactividad ya no es fijo, lo elige cada administrador
// (5 minutos por defecto; ver core/models/preferences).
export function idleExpired(lastActivityAt: number, now: number, idleMinutes: number): boolean {
    // 0: no se cierra por inactividad.
    return idleMinutes > 0 && now - lastActivityAt >= idleMinutes * 60 * 1000;
}
// Único rol que puede entrar al panel.
export const ADMIN_ROLE = "Admin";

// Lo que la API mete dentro del token.
interface TokenPayload {
    user?: User;
    roles?: unknown;
    exp?: number;
}

// Lee el contenido del token SIN verificar la firma: solo decide qué mostrar.
// La autorización real la hace la API en cada petición.
export function readToken(token: string, now: number): Session | null {
    try {
        // El token tiene 3 partes separadas por puntos; la segunda son los datos en base64.
        const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
        const payload = JSON.parse(new TextDecoder().decode(bytes)) as TokenPayload;

        // Sin usuario o ya caducado (`exp` viene en segundos): no sirve.
        if (!payload.user || (payload.exp !== undefined && payload.exp * 1000 <= now)) return null;

        // Solo se aceptan roles que sean texto.
        const roles = Array.isArray(payload.roles)
            ? payload.roles.filter((role): role is string => typeof role === "string")
            : [];

        return { token, user: payload.user, roles };
    } catch {
        return null;
    }
}

// Indica si la sesión es de un administrador.
export function isAdmin(session: Session): boolean {
    return session.roles.includes(ADMIN_ROLE);
}
