// Avisos de que no hay nada que mostrar.
import type { ReactNode } from "react";
import { Card } from "./card";
import "./layout.css";

// Tarjeta con un aviso: por qué no hay datos.
export function MessageCard({ children }: { children: ReactNode }) {
    return <Card><p role="status">{children}</p></Card>;
}

// Aviso centrado dentro de una tarjeta que ya existe.
export function EmptyState({ children }: { children: ReactNode }) {
    return <p className="empty-state" role="status">{children}</p>;
}
