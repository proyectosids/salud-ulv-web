// Título de una sección, con su cifra destacada y sus botones. Antes cada
// pantalla armaba su propio encabezado.
import type { ReactNode } from "react";
import "./layout.css";

interface PageHeaderProps {
    title: string;
    subtitle?: string;
    // Cifra destacada, p. ej. "64 usuarios registrados".
    total?: ReactNode;
    // Botones de la sección.
    children?: ReactNode;
}

export function PageHeader({ title, subtitle, total, children }: PageHeaderProps) {
    return (
        <header className="page-header">
            <div>
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
            {(total || children) && (
                <div className="page-actions">
                    {total && <p className="page-total">{total}</p>}
                    {children}
                </div>
            )}
        </header>
    );
}
