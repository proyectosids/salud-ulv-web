// Recuadros de cifras en columnas que se acomodan solas.
import type { ReactNode } from "react";
import "./layout.css";

interface TileGridProps {
    children: ReactNode;
    // Sueltos sobre el fondo de la página: cada recuadro lleva fondo y sombra.
    raised?: boolean;
    // Con espacio arriba y abajo.
    spaced?: boolean;
}

export function TileGrid({ children, raised = false, spaced = false }: TileGridProps) {
    const classes = ["tile-grid", raised ? "is-raised" : "", spaced ? "is-spaced" : ""].filter(Boolean).join(" ");

    return <div className={classes}>{children}</div>;
}
