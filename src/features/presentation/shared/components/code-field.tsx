// Código de verificación del correo y su botón para reenviarlo. Los usan el
// registro y "Cambiar contraseña".
import { CODE_LENGTH } from "../../../../core/application/usecases/auth/registrationRules";
import { LinkButton } from "./link-button";
import { TextField } from "./text-field";

// Solo acepta dígitos.
export function CodeField({ value, onChange }: { value: string; onChange: (code: string) => void }) {
    return (
        <TextField label="Código de verificación" name="code" inputMode="numeric" autoComplete="one-time-code"
            maxLength={CODE_LENGTH} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
    );
}

// `wait`: segundos que faltan para poder pedir otro.
export function ResendCodeButton({ wait, disabled, onClick }: {
    wait: number; disabled: boolean; onClick: () => void;
}) {
    return (
        <LinkButton disabled={disabled || wait > 0} onClick={onClick}>
            {wait > 0 ? `Reenviar código en ${wait} s` : "Reenviar código"}
        </LinkButton>
    );
}
