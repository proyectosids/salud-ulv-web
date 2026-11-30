// Marco de una gráfica con su título, y el aviso cuando no se puede dibujar.
import type { ReactNode } from "react";
import "./layout.css";

export function ChartFigure({ title, children }: { title: string; children: ReactNode }) {
    return (
        <figure className="chart">
            <figcaption>{title}</figcaption>
            {children}
        </figure>
    );
}

export function EmptyChart({ title, message = "Datos insuficientes para esta gráfica." }: {
    title: string; message?: string;
}) {
    return (
        <ChartFigure title={title}>
            <p className="empty-chart" role="status">{message}</p>
        </ChartFigure>
    );
}
