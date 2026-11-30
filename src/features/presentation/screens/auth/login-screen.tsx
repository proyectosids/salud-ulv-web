// UC-002: inicio de sesión del administrador. Diseño según login_page.dart.
// UC-001: enlace "Crear cuenta", política de privacidad y marco compartido (auth-layout).
import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { AtIcon } from "../../shared/components/icons";
import { LinkButton } from "../../shared/components/link-button";
import { PasswordField } from "../../shared/components/password-field";
import { TextField } from "../../shared/components/text-field";
import { AuthLayout } from "./auth-layout";
import { PrivacyNotice } from "./privacy-notice";
import "./register-screen.css";

// Lo que recibe la pantalla: estado de la petición y la función para entrar.
interface LoginScreenProps {
    loading: boolean;
    error: string | null;
    expired: boolean;
    // UC-003: se cerró porque la cuenta ya no es administradora.
    forbidden: boolean;
    onLogin: (input: string, password: string) => void;
    onRegister: () => void;
}

export function LoginScreen({ loading, error, expired, forbidden, onLogin, onRegister }: LoginScreenProps) {
    // Lo que escribe la persona y el aviso de campos vacíos.
    const [input, setInput] = useState("");
    const [password, setPassword] = useState("");
    const [missing, setMissing] = useState<string | null>(null);

    // Al enviar: valida que no falten campos y llama al inicio de sesión.
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (input.trim() === "") return setMissing("Por favor ingresa tu matrícula o correo.");
        if (password.trim() === "") return setMissing("Por favor ingresa tu contraseña.");

        setMissing(null);
        onLogin(input, password);
    };

    // Se muestra un solo aviso: campo vacío, error de la API o sesión vencida.
    const message = missing
        ?? error
        ?? (forbidden ? "Tu cuenta no tiene acceso al panel administrativo." : null)
        ?? (expired ? "Tu sesión se cerró por inactividad. Inicia sesión de nuevo." : null);

    return (
        <AuthLayout>
            <header className="login-header">
                <h1>¡Hola de Nuevo!</h1>
                <p>Bienvenido de regreso a Salud ULV</p>
            </header>

            <form className="login-form" onSubmit={submit} noValidate>
                <h2>Inicia sesión</h2>

                {/* Matrícula o correo. */}
                <TextField
                    label="Matrícula o correo electrónico"
                    name="username"
                    autoComplete="username"
                    maxLength={254}
                    icon={<AtIcon />}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                />
                {/* Contraseña, con botón para verla. */}
                <PasswordField
                    label="Contraseña"
                    name="password"
                    autoComplete="current-password"
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                {/* Aviso de error. */}
                {message && <AlertMessage message={message} />}

                {/* Se deshabilita mientras se espera la respuesta. */}
                <Button type="submit" fullWidth disabled={loading}>
                    {loading ? "Entrando..." : "Entrar"}
                </Button>

                <PrivacyNotice action="Al iniciar sesión con una cuenta" />
            </form>

            <p className="auth-footer">
                ¿No tienes una cuenta?{" "}
                <LinkButton onClick={onRegister}>Crear cuenta</LinkButton>
            </p>
        </AuthLayout>
    );
}
