import type { ReactNode } from "react";
import "./components.css";

// Contenedor blanco con bordes redondeados y sombra.
export function Card({ children }: { children: ReactNode }) {
    return <div className="card">{children}</div>;
}
