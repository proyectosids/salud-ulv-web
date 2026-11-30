import type { SessionState } from "../../../models/session";
import type { IPreferencesRepo } from "../../repos/preferences-repo";
import type { ISessionRepo } from "../../repos/session-repo";
import type { IGetSession } from "../../repos/usecases/auth-usecases";
import { idleExpired, isAdmin, readToken } from "./sessionRules";

// Solo consulta: no borra ni renueva la sesión.
export class GetSessionUseCase implements IGetSession {
    private readonly sessions: ISessionRepo;
    // Perfil: de aquí sale el tiempo de inactividad de la cuenta.
    private readonly preferences: IPreferencesRepo;

    constructor(sessions: ISessionRepo, preferences: IPreferencesRepo) {
        this.sessions = sessions;
        this.preferences = preferences;
    }

    execute(): SessionState {
        // Sin nada guardado no hay sesión.
        const stored = this.sessions.read();
        if (stored == null) return { status: "none" };

        // Vence si el token caducó o ya no es de administrador.
        const now = Date.now();
        const session = readToken(stored.token, now);
        if (session == null || !isAdmin(session)) return { status: "expired" };

        // También si pasó sin actividad el tiempo que eligió la cuenta.
        const idleMinutes = this.preferences.readIdleMinutes(session.user.userUUID);
        if (idleExpired(stored.lastActivityAt, now, idleMinutes)) return { status: "expired" };

        return { status: "active", session };
    }
}
