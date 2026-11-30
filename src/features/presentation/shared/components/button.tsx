import type { ButtonHTMLAttributes } from "react";
import "./components.css";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { fullWidth?: boolean };

// Botón con el estilo de la app; `fullWidth` lo estira.
export function Button({ fullWidth = false, type = "button", ...props }: ButtonProps) {
    return <button {...props} type={type} className={fullWidth ? "button button-full" : "button"} />;
}
