// UC-001: registro en tres pasos, con los mismos datos que la app (sign_up_page.dart).
// El código, los requisitos de la contraseña y los enlaces son compartidos.
import { useState, type FormEvent } from "react";
import { FIELD_LIMITS } from "../../../../core/application/usecases/auth/registrationRules";
import type { Credentials, Profile } from "../../../../core/models/registration";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { CodeField, ResendCodeButton } from "../../shared/components/code-field";
import { AtIcon } from "../../shared/components/icons";
import { LinkButton } from "../../shared/components/link-button";
import { PasswordField } from "../../shared/components/password-field";
import { PasswordRules } from "../../shared/components/password-rules";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { TextField } from "../../shared/components/text-field";
import { useRegister, type RegisterUseCases } from "../../hooks/register-states";
import { AuthLayout } from "./auth-layout";
import { PrivacyNotice } from "./privacy-notice";
import { RegisterDone } from "./register-done";
import "./register-screen.css";

const STEP_TITLES = {
    credentials: "Paso 1 de 3: tu cuenta",
    code: "Paso 2 de 3: verifica tu correo",
    profile: "Paso 3 de 3: tus datos",
};

interface RegisterScreenProps {
    usecases: RegisterUseCases;
    onBack: () => void;
}

export function RegisterScreen({ usecases, onBack }: RegisterScreenProps) {
    const { step, loading, error, exists, wait, submitCredentials, resend, submitCode, submitProfile, backToCredentials } =
        useRegister(usecases);

    // Lo escrito se conserva al cambiar de paso. La contraseña solo queda en memoria.
    const [credentials, setCredentials] = useState<Credentials>({ userCode: "", email: "", password: "" });
    const [code, setCode] = useState("");
    const [profile, setProfile] = useState<Profile>({ firstname: "", surname: "", lastname: "", typeID: 1 });

    const submit = (action: () => void) => (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!loading) action();
    };

    // Aviso de error y, si la cuenta existe, el acceso al inicio de sesión.
    const alerts = (
        <>
            {error && <AlertMessage message={error} />}
            {exists && <LinkButton onClick={onBack}>Ir al inicio de sesión</LinkButton>}
        </>
    );

    if (step === "done") {
        return <AuthLayout><RegisterDone onBack={onBack} /></AuthLayout>;
    }

    return (
        <AuthLayout>
            <header className="login-header">
                <h1>¡Únete a Salud ULV!</h1>
                <p>{STEP_TITLES[step]}</p>
            </header>

            {step === "credentials" && (
                <form key="credentials" className="login-form" noValidate
                    onSubmit={submit(() => { setCode(""); submitCredentials(credentials); })}>
                    <TextField
                        label="Matrícula o código"
                        name="userCode"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={FIELD_LIMITS.userCode}
                        value={credentials.userCode}
                        onChange={(e) => setCredentials({ ...credentials, userCode: e.target.value })}
                    />
                    <TextField
                        label="Correo electrónico"
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={FIELD_LIMITS.email}
                        icon={<AtIcon />}
                        value={credentials.email}
                        onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                    />
                    <PasswordField
                        label="Contraseña"
                        name="new-password"
                        autoComplete="new-password"
                        maxLength={FIELD_LIMITS.password}
                        value={credentials.password}
                        onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                    />
                    <PasswordRules password={credentials.password} />

                    {alerts}

                    <Button type="submit" fullWidth disabled={loading}>
                        {loading ? "Enviando..." : "Continuar"}
                    </Button>
                    <PrivacyNotice action="Al crear una cuenta" />
                </form>
            )}

            {step === "code" && (
                <form key="code" className="login-form" noValidate
                    onSubmit={submit(() => submitCode(credentials.email, code))}>
                    <p>
                        Enviamos un código de verificación a <strong>{credentials.email.trim()}</strong>.
                        Si no lo encuentras, revisa la sección de Spam.
                    </p>
                    <CodeField value={code} onChange={setCode} />

                    {alerts}

                    <Button type="submit" fullWidth disabled={loading}>
                        {loading ? "Espera..." : "Verificar"}
                    </Button>
                    <div className="auth-actions">
                        <LinkButton disabled={loading} onClick={backToCredentials}>
                            Cambiar datos
                        </LinkButton>
                        <ResendCodeButton wait={wait} disabled={loading}
                            onClick={() => { setCode(""); resend(credentials.email); }} />
                    </div>
                </form>
            )}

            {step === "profile" && (
                <form key="profile" className="login-form" noValidate
                    onSubmit={submit(() => submitProfile(credentials, profile))}>
                    <TextField
                        label="Nombre"
                        name="firstname"
                        autoComplete="given-name"
                        maxLength={FIELD_LIMITS.firstname}
                        value={profile.firstname}
                        onChange={(e) => setProfile({ ...profile, firstname: e.target.value })}
                    />
                    <TextField
                        label="Apellido paterno"
                        name="surname"
                        autoComplete="family-name"
                        maxLength={FIELD_LIMITS.surname}
                        value={profile.surname}
                        onChange={(e) => setProfile({ ...profile, surname: e.target.value })}
                    />
                    <TextField
                        label="Apellido materno"
                        name="lastname"
                        autoComplete="additional-name"
                        maxLength={FIELD_LIMITS.lastname}
                        value={profile.lastname}
                        onChange={(e) => setProfile({ ...profile, lastname: e.target.value })}
                    />
                    <div className="auth-occupation">
                        <span>Ocupación en ULV</span>
                        <SegmentedControl
                            label="Ocupación en ULV"
                            value={profile.typeID === 1 ? "1" : "2"}
                            options={[{ value: "1", label: "Empleado" }, { value: "2", label: "Estudiante" }]}
                            onChange={(value) => setProfile({ ...profile, typeID: value === "1" ? 1 : 2 })}
                        />
                    </div>

                    {alerts}

                    <Button type="submit" fullWidth disabled={loading}>
                        {loading ? "Creando cuenta..." : "Crear cuenta"}
                    </Button>
                </form>
            )}

            <p className="auth-footer">
                ¿Ya tienes una cuenta?{" "}
                <LinkButton onClick={onBack}>Inicia sesión</LinkButton>
            </p>
        </AuthLayout>
    );
}
