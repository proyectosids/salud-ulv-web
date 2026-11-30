import { AuthError } from "../../../models/auth-error";
import type { Session } from "../../../models/session";
import type { IAuthRepo } from "../../repos/auth-repo";
import type { ISessionRepo } from "../../repos/session-repo";
import type { ILogin } from "../../repos/usecases/auth-usecases";
import { isAdmin, readToken } from "./sessionRules";

// UC-002: pide el token a la API, comprueba que sea de un administrador y lo guarda.
export class LoginUseCase implements ILogin {
    private readonly repo: IAuthRepo;
    private readonly sessions: ISessionRepo;

    constructor(repo: IAuthRepo, sessions: ISessionRepo) {
        this.repo = repo;
        this.sessions = sessions;
    }

    async execute(input: string, password: string): Promise<Session> {
        // Mismo recorte que hace la app móvil antes de enviar.
        const token = await this.repo.login(input.trim(), password.trim());

        // Se lee el contenido del token para saber quién es y qué rol tiene.
        const session = readToken(token, Date.now());
        if (session == null) throw new AuthError("server", "La respuesta del servidor no es válida.");

        // Solo un administrador entra; de lo contrario no se guarda nada.
        if (!isAdmin(session)) {
            throw new AuthError("forbidden", "Tu cuenta no tiene acceso al panel administrativo.");
        }

        // Se guarda con la hora actual, para contar la inactividad.
        this.sessions.write({ token, lastActivityAt: Date.now() });
        return session;
    }
}
