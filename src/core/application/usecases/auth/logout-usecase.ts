import type { ISessionRepo } from "../../repos/session-repo";
import type { ILogout } from "../../repos/usecases/auth-usecases";

// Cierra la sesión borrando lo guardado.
export class LogoutUseCase implements ILogout {
    private readonly sessions: ISessionRepo;

    constructor(sessions: ISessionRepo) { this.sessions = sessions }

    execute(): void {
        this.sessions.clear();
    }
}
