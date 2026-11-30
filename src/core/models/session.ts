// UC-002: sesión del panel administrativo.
import type { User } from "./user";

// Sesión ya leída: el token y lo que dice dentro.
export interface Session {
    token: string;
    user: User;
    roles: string[];
}

// Lo único que se guarda: el usuario y los roles siempre se leen del token.
export interface StoredSession {
    token: string;
    lastActivityAt: number;
}

// En qué estado está la sesión: activa, vencida, sin iniciar o, UC-003, sin acceso
// porque la cuenta dejó de ser administradora.
export type SessionState =
    | { status: "active"; session: Session }
    | { status: "expired" }
    | { status: "forbidden" }
    | { status: "none" };
