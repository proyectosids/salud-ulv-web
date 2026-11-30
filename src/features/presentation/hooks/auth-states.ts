// auth-states.ts
import { useCallback, useEffect, useState } from "react";
import type { IGetSession, ILogin, ILogout, IRenewSession } from "../../../core/application/repos/usecases/auth-usecases";
import type { SessionState } from "../../../core/models/session";
import { AuthError } from "../../../core/models/auth-error";

// Acciones del usuario que cuentan como actividad.
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;
// Como máximo una renovación por segundo.
const RENEW_THROTTLE_MS = 1000;
// Cada cuánto se revisa si la sesión venció.
const CHECK_EVERY_MS = 1000;

// Casos de uso que necesita el hook.
interface AuthUseCases {
    login: ILogin;
    getSession: IGetSession;
    renewSession: IRenewSession;
    logout: ILogout;
    // UC-003: avisa cuando la API ya no reconoce a la cuenta como administradora.
    watchForbidden: (listener: () => void) => () => void;
}

// Los casos de uso deben ser estables (creados fuera del componente).
export const useAuth = (usecases: AuthUseCases) => {
    // Estado de la sesión (al abrir se recupera la guardada), carga y error.
    const [state, setState] = useState<SessionState>(() => usecases.getSession.execute());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Inicia sesión y actualiza la pantalla.
    const login = useCallback(async (input: string, password: string) => {
        setLoading(true);
        setError(null);
        try {
            const session = await usecases.login.execute(input, password);
            setState({ status: "active", session });
        } catch (error) {
            setError(error instanceof AuthError ? error.message : "Error inesperado");
        } finally {
            setLoading(false);
        }
    }, [usecases]);

    // Cierra la sesión y vuelve al login.
    const logout = useCallback(() => {
        usecases.logout.execute();
        setError(null);
        setState({ status: "none" });
    }, [usecases]);

    // UC-003: sin acceso al panel, la sesión se borra y se explica en el login.
    useEffect(() => {
        if (state.status !== "active") return;
        return usecases.watchForbidden(() => {
            usecases.logout.execute();
            setState({ status: "forbidden" });
        });
    }, [state.status, usecases]);

    // Una sesión vencida se borra del almacenamiento.
    useEffect(() => {
        if (state.status === "expired") usecases.logout.execute();
    }, [state.status, usecases]);

    // Mientras está activa: renueva con la actividad y revisa cada segundo.
    useEffect(() => {
        if (state.status !== "active") return;

        let renewedAt = 0;
        const apply = (next: SessionState) => {
            if (next.status !== "active") setState(next);
        };
        const onActivity = () => {
            if (Date.now() - renewedAt < RENEW_THROTTLE_MS) return;
            renewedAt = Date.now();
            apply(usecases.renewSession.execute());
        };
        const check = () => apply(usecases.getSession.execute());

        ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));
        document.addEventListener("visibilitychange", check);
        const timer = window.setInterval(check, CHECK_EVERY_MS);

        // Al salir se quitan los eventos y el temporizador.
        return () => {
            ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity));
            document.removeEventListener("visibilitychange", check);
            window.clearInterval(timer);
        };
    }, [state.status, usecases]);

    return { state, loading, error, login, logout };
};
