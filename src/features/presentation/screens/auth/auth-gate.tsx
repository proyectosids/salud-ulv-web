// UC-002: decide entre el login y el panel según la sesión.
// Consultar usuarios: el panel ya no recibe el usuario (se quitó el saludo).
// UC-001: sin sesión se puede pasar del login al registro y regresar.
import { useState } from "react";
import { CheckAccountUseCase } from "../../../../core/application/usecases/auth/checkAccount-usecase";
import { GetSessionUseCase } from "../../../../core/application/usecases/auth/getSession-usecase";
import { LoginUseCase } from "../../../../core/application/usecases/auth/login-usecase";
import { LogoutUseCase } from "../../../../core/application/usecases/auth/logout-usecase";
import { RegisterAccountUseCase } from "../../../../core/application/usecases/auth/register-usecase";
import { RenewSessionUseCase } from "../../../../core/application/usecases/auth/renewSession-usecase";
import { SendCodeUseCase } from "../../../../core/application/usecases/auth/sendCode-usecase";
import { VerifyCodeUseCase } from "../../../../core/application/usecases/auth/verifyCode-usecase";
import { accessEvents } from "../../../services/access-events";
import { AuthRepo } from "../../../services/auth-services";
import { PreferencesRepo } from "../../../services/preferences-services";
import { RegisterRepo } from "../../../services/register-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { useAuth } from "../../hooks/auth-states";
import { PanelScreen } from "../admin/panel-screen";
import { LoginScreen } from "./login-screen";
import { RegisterScreen } from "./register-screen";

// Se crean una sola vez las piezas (almacenamiento, API y casos de uso).
const sessions = new SessionStorageRepo();
const getSession = new GetSessionUseCase(sessions, new PreferencesRepo());
const usecases = {
    login: new LoginUseCase(new AuthRepo(), sessions),
    getSession,
    renewSession: new RenewSessionUseCase(sessions, getSession),
    logout: new LogoutUseCase(sessions),
    watchForbidden: accessEvents.watch,
};

// UC-001: piezas del registro.
const registrations = new RegisterRepo();
const registerUsecases = {
    checkAccount: new CheckAccountUseCase(registrations),
    sendCode: new SendCodeUseCase(registrations),
    verifyCode: new VerifyCodeUseCase(registrations),
    register: new RegisterAccountUseCase(registrations),
};

// Con sesión activa muestra el panel; si no, el login o el registro.
export function AuthGate() {
    const { state, loading, error, login, logout } = useAuth(usecases);

    const [registering, setRegistering] = useState(false);

    if (state.status === "active") return <PanelScreen session={state.session} onLogout={logout} />;

    if (registering) return <RegisterScreen usecases={registerUsecases} onBack={() => setRegistering(false)} />;

    return (
        <LoginScreen loading={loading} error={error} expired={state.status === "expired"}
            forbidden={state.status === "forbidden"} onLogin={login}
            onRegister={() => setRegistering(true)} />
    );
}
