// Botón con apariencia de enlace. Reemplaza las tres copias que había
// (link-button, auth-link y profile-link).
import type { ButtonHTMLAttributes } from "react";
import "./layout.css";

export function LinkButton({ type = "button", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
    return <button {...props} type={type} className={className ? `link-button ${className}` : "link-button"} />;
}
