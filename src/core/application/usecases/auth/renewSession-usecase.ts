import type { SessionState } from "../../../models/session";
import type { ISessionRepo } from "../../repos/session-repo";
import type { IGetSession, IRenewSession } from "../../repos/usecases/auth-usecases";

// Se ejecuta con la actividad del usuario. Una sesión ya vencida no revive.
export class RenewSessionUseCase implements IRenewSession {
    private readonly sessions: ISessionRepo;
    private readonly getSession: IGetSession;

    constructor(sessions: ISessionRepo, getSession: IGetSession) {
        this.sessions = sessions;
        this.getSession = getSession;
    }

    execute(): SessionState {
        const state = this.getSession.execute();
        // Solo si sigue activa se actualiza la hora de la última actividad.
        if (state.status === "active") {
            this.sessions.write({ token: state.session.token, lastActivityAt: Date.now() });
        }
        return state;
    }
}
