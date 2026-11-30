// Campos en columnas que se acomodan solas: filtros y selectores de gráficas.
import type { ReactNode } from "react";
import "./layout.css";

interface FieldGridProps {
    children: ReactNode;
    // true: los lectores de pantalla lo anuncian como búsqueda.
    search?: boolean;
    // Con espacio arriba y abajo (selectores dentro de una tarjeta).
    spaced?: boolean;
    className?: string;
}

export function FieldGrid({ children, search = false, spaced = false, className }: FieldGridProps) {
    const classes = ["field-grid", spaced ? "is-spaced" : "", className ?? ""].filter(Boolean).join(" ");

    return <div className={classes} role={search ? "search" : undefined}>{children}</div>;
}
