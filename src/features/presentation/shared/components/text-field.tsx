import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import "./components.css";

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className" | "prefix"> & {
    label: string;
    icon?: ReactNode;
    action?: ReactNode;
};

// Campo de texto con etiqueta, icono y botón opcionales.
export function TextField({ label, icon, action, ...input }: TextFieldProps) {
    const id = useId();

    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>
            <div className="field-box">
                {icon}
                <input id={id} {...input} />
                {action}
            </div>
        </div>
    );
}
