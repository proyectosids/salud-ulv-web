import { useState, type ComponentProps } from "react";
import { TextField } from "./text-field";
import { EyeIcon, EyeOffIcon, LockIcon } from "./icons";

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, "type" | "icon" | "action">;

// Campo de contraseña que permite mostrarla u ocultarla.
export function PasswordField(props: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);

    return (
        <TextField
            {...props}
            type={visible ? "text" : "password"}
            icon={<LockIcon />}
            action={
                <button
                    type="button"
                    className="field-action"
                    onClick={() => setVisible((value) => !value)}
                    aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={visible}
                >
                    {visible ? <EyeOffIcon /> : <EyeIcon />}
                </button>
            }
        />
    );
}
