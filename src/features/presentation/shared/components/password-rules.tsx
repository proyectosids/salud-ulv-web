// Requisitos de la contraseña, marcados conforme se cumplen. Antes había una
// copia en el registro y otra en "Cambiar contraseña".
import { passwordRequirements } from "../../../../core/application/usecases/auth/registrationRules";
import "./layout.css";

// `showState`: escribe "(cumplido)" o "(pendiente)" a la vista; si no, solo lo
// anuncian los lectores de pantalla.
export function PasswordRules({ password, showState = false }: { password: string; showState?: boolean }) {
    return (
        <ul className="password-rules" aria-label="Requisitos de la contraseña">
            {passwordRequirements(password.trim()).map((rule) => (
                <li key={rule.label} className={rule.met ? "password-rule-met" : undefined}>
                    <span aria-hidden="true">{rule.met ? "✓" : "○"}</span> {rule.label}
                    <span className={showState ? undefined : "visually-hidden"}>
                        {rule.met ? " (cumplido)" : " (pendiente)"}
                    </span>
                </li>
            ))}
        </ul>
    );
}
