// Perfil: cambiar la contraseña en tres pasos, como en la app.
// El código y los requisitos de la contraseña son compartidos.
import { useState, type FormEvent } from "react";
import { FIELD_LIMITS } from "../../../../core/application/usecases/auth/registrationRules";
import { useChangePassword, type ChangePasswordUseCases } from "../../hooks/account-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { CodeField, ResendCodeButton } from "../../shared/components/code-field";
import { Modal } from "../../shared/components/modal";
import { PasswordField } from "../../shared/components/password-field";
import { PasswordRules } from "../../shared/components/password-rules";

interface ChangePasswordProps {
    email: string;
    usecases: ChangePasswordUseCases;
    onClose: () => void;
}

export function ChangePassword({ email, usecases, onClose }: ChangePasswordProps) {
    const { step, loading, error, wait, sendCode, submitCode, submitPassword } = useChangePassword(usecases, email);
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");

    const submit = (action: () => void) => (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!loading) action();
    };

    return (
        <Modal title="Cambiar contraseña" onClose={onClose} busy={loading}>
            {step === "send" && (
                <form className="modal-form" noValidate onSubmit={submit(sendCode)}>
                    <p>Paso 1 de 3: enviaremos un código de verificación a <strong>{email}</strong>.</p>
                    {error && <AlertMessage message={error} />}
                    <Button type="submit" fullWidth disabled={loading}>
                        {loading ? "Enviando..." : "Enviar código"}
                    </Button>
                </form>
            )}

            {step === "code" && (
                <form key="code" className="modal-form" noValidate onSubmit={submit(() => submitCode(code))}>
                    <p>Paso 2 de 3: escribe el código que enviamos a <strong>{email}</strong>. Revisa también Spam.</p>
                    <CodeField value={code} onChange={setCode} />
                    {error && <AlertMessage message={error} />}
                    <Button type="submit" fullWidth disabled={loading}>{loading ? "Espera..." : "Verificar"}</Button>
                    <ResendCodeButton wait={wait} disabled={loading}
                        onClick={() => { setCode(""); sendCode(); }} />
                </form>
            )}

            {step === "password" && (
                <form key="password" className="modal-form" noValidate
                    onSubmit={submit(() => submitPassword(password, confirmation))}>
                    <p>Paso 3 de 3: escribe tu contraseña nueva.</p>
                    <PasswordField label="Contraseña nueva" name="new-password" autoComplete="new-password"
                        maxLength={FIELD_LIMITS.password} value={password}
                        onChange={(e) => setPassword(e.target.value)} />
                    <PasswordField label="Repite la contraseña" name="confirm-password" autoComplete="new-password"
                        maxLength={FIELD_LIMITS.password} value={confirmation}
                        onChange={(e) => setConfirmation(e.target.value)} />
                    <PasswordRules password={password} showState />
                    {error && <AlertMessage message={error} />}
                    <Button type="submit" fullWidth disabled={loading}>
                        {loading ? "Guardando..." : "Guardar contraseña"}
                    </Button>
                </form>
            )}

            {step === "done" && <p role="status">Tu contraseña se cambió. Úsala la próxima vez que inicies sesión.</p>}
        </Modal>
    );
}
