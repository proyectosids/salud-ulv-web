// Fila de selectores segmentados sobre el fondo de la página (vista, tipo de
// actividad, sección, periodo).
import type { ReactNode } from "react";
import "./layout.css";

export function ControlBar({ children }: { children: ReactNode }) {
    return <div className="control-bar">{children}</div>;
}
