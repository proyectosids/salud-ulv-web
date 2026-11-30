// Perfil del administrador: cuenta, sesión, apariencia e información.
import { useState, type ReactNode } from "react";
import { ChangePasswordUseCase } from "../../../../core/application/usecases/account/changePassword-usecase";
import { DeleteAccountUseCase } from "../../../../core/application/usecases/account/deleteAccount-usecase";
import { SendCodeUseCase } from "../../../../core/application/usecases/auth/sendCode-usecase";
import { VerifyCodeUseCase } from "../../../../core/application/usecases/auth/verifyCode-usecase";
import { IDLE_OPTIONS, PALETTES, type Appearance, type IdleMinutes, type ThemeMode } from "../../../../core/models/preferences";
import type { Session } from "../../../../core/models/session";
import { AccountRepo } from "../../../services/account-services";
import { PreferencesRepo } from "../../../services/preferences-services";
import { RegisterRepo } from "../../../services/register-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { theme } from "../../../services/theme-services";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { Modal } from "../../shared/components/modal";
import { PageHeader } from "../../shared/components/page-header";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { SelectField } from "../../shared/components/select-field";
import { PRIVACY_URL } from "../../shared/links";
import { About } from "./about";
import { ChangePassword } from "./change-password";
import { DeleteAccount } from "./delete-account";
import "./profile-screen.css";

// Piezas de la pantalla: el repositorio lee el token de la sesión guardada.
const sessions = new SessionStorageRepo();
const preferences = new PreferencesRepo();
const account = new AccountRepo(() => sessions.read()?.token ?? null);
const codes = new RegisterRepo();
const passwordUsecases = {
    sendCode: new SendCodeUseCase(codes),
    verifyCode: new VerifyCodeUseCase(codes),
    changePassword: new ChangePasswordUseCase(account),
};
const deleteUsecase = new DeleteAccountUseCase(account);

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
    { value: "system", label: "Sistema" },
    { value: "light", label: "Claro" },
    { value: "dark", label: "Oscuro" },
];

const idleLabel = (minutes: IdleMinutes) => {
    if (minutes === 0) return "Sin cierre por inactividad";
    if (minutes < 60) return `${minutes} minutos`;
    return minutes === 60 ? "1 hora" : `${minutes / 60} horas`;
};

type Open = "password" | "logout" | "delete" | "about" | null;

// Fila que abre una ventana.
function Row({ children, danger = false, onClick }: { children: ReactNode; danger?: boolean; onClick: () => void }) {
    return (
        <button type="button" className={danger ? "profile-row profile-row-danger" : "profile-row"} onClick={onClick}>
            <span>{children}</span>
            <span aria-hidden="true">›</span>
        </button>
    );
}

export function ProfileScreen({ session, onLogout }: { session: Session; onLogout: () => void }) {
    const { user } = session;
    const name = [user.firstname, user.surname, user.lastname].filter(Boolean).join(" ");
    const initials = [user.firstname, user.surname].map((part) => part?.charAt(0) ?? "").join("").toUpperCase();

    const [open, setOpen] = useState<Open>(null);
    const [appearance, setAppearance] = useState<Appearance>(() => theme.current());
    const [idle, setIdle] = useState<IdleMinutes>(() => preferences.readIdleMinutes(user.userUUID));
    const close = () => setOpen(null);

    const changeAppearance = (next: Appearance) => {
        theme.change(next);
        setAppearance(next);
    };
    const changeIdle = (value: string) => {
        const minutes = IDLE_OPTIONS.find((option) => String(option) === value);
        if (minutes === undefined) return;
        preferences.writeIdleMinutes(user.userUUID, minutes);
        setIdle(minutes);
    };

    return (
        <div className="profile">
            <PageHeader title="Perfil" subtitle="Tu cuenta, seguridad y preferencias" />

            <Card>
                <div className="profile-heading">
                    <span className="profile-avatar" aria-hidden="true">{initials}</span>
                    <div>
                        <h2>{name}</h2>
                        <p>{user.email}</p>
                        <p>Matrícula {user.userCode} · Administrador</p>
                    </div>
                </div>
            </Card>

            <div className="profile-columns">
                <div className="profile-column">
                    <Card>
                        <h2>Mi cuenta</h2>
                        <Row onClick={() => setOpen("password")}>Cambiar contraseña</Row>
                        <Row onClick={() => setOpen("logout")}>Cerrar sesión</Row>
                        <Row danger onClick={() => setOpen("delete")}>Eliminar cuenta</Row>
                    </Card>

                    <Card>
                        <h2>Sesión</h2>
                        <SelectField label="Cerrar la sesión tras un tiempo sin actividad" value={String(idle)}
                            options={IDLE_OPTIONS.map((minutes) => ({ value: String(minutes), label: idleLabel(minutes) }))}
                            onChange={(e) => changeIdle(e.target.value)} />
                        <p className="profile-note">
                            {idle === 0
                                ? "Cualquier persona que use este equipo podrá ver los datos mientras la pestaña siga abierta."
                                : "Mientras uses el panel, la sesión se mantiene."}
                            {" "}Al cerrar la pestaña siempre se cierra. Se guarda para tu cuenta en este navegador.
                        </p>
                    </Card>
                </div>

                <div className="profile-column">
                    <Card>
                        <h2>Apariencia</h2>
                        <p className="profile-label">Tema</p>
                        <SegmentedControl label="Tema" value={appearance.mode} options={THEME_OPTIONS}
                            onChange={(mode) => changeAppearance({ ...appearance, mode })} />
                        <p className="profile-label">Paleta de colores</p>
                        <div className="profile-palettes" role="group" aria-label="Paleta de colores">
                            {PALETTES.map((palette) => (
                                <button key={palette.id} type="button" className="profile-palette"
                                    aria-pressed={appearance.palette === palette.id}
                                    onClick={() => changeAppearance({ ...appearance, palette: palette.id })}>
                                    <span className={`profile-swatch swatch-${palette.id}`} aria-hidden="true" />
                                    {palette.label}
                                </button>
                            ))}
                        </div>
                    </Card>

                    <Card>
                        <h2>Información</h2>
                        <Row onClick={() => setOpen("about")}>Acerca de</Row>
                        <a className="profile-row" href={PRIVACY_URL} target="_blank" rel="noreferrer">
                            <span>Política de Privacidad</span>
                            <span aria-hidden="true">↗</span>
                        </a>
                    </Card>
                </div>
            </div>

            {open === "password" && <ChangePassword email={user.email} usecases={passwordUsecases} onClose={close} />}
            {open === "delete" && (
                <DeleteAccount email={user.email} usecase={deleteUsecase} onDeleted={onLogout} onClose={close} />
            )}
            {open === "about" && <About onClose={close} />}
            {open === "logout" && (
                <Modal title="Cerrar sesión" onClose={close}>
                    <p>¿Quieres cerrar sesión?</p>
                    <Button fullWidth onClick={onLogout}>Cerrar sesión</Button>
                </Modal>
            )}
        </div>
    );
}
