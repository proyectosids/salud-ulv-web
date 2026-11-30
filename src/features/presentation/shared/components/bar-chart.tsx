// Barras horizontales de una sola serie (sin dependencias).
// El marco con título es el compartido (chart-figure).
import { ChartFigure } from "./chart-figure";
import "./components.css";
import "./series.css";
import type { SeriesTone } from "./stat-chart";

// Un dato de gráfica: identificador, texto y cantidad.
export interface ChartDatum {
    key: string;
    label: string;
    count: number;
}

// UC-502: `tone` pinta la barra con el color de un grupo comparado.
export function BarChart({ title, data }: { title: string; data: (ChartDatum & { tone?: SeriesTone })[] }) {
    // La barra más larga ocupa el 100 %; las demás, en proporción.
    const max = Math.max(1, ...data.map((item) => item.count));

    return (
        <ChartFigure title={title}>
            <ul className="bar-chart">
                {data.map((item) => (
                    <li key={item.key} title={`${item.label}: ${item.count}`}>
                        <span className="bar-label">{item.label}</span>
                        {/* SVG: el ancho es un atributo, sin estilos en línea. */}
                        <svg className="bar-track" aria-hidden="true">
                            <rect className={item.tone ? `bar-fill series-${item.tone}` : "bar-fill"}
                                width={`${(item.count / max) * 100}%`} height="100%" rx="4" />
                            {item.count > 0 && <rect className={item.tone ? `bar-fill series-${item.tone}` : "bar-fill"}
                                width="4" height="100%" />}
                        </svg>
                        <span className="bar-value">{item.count}</span>
                    </li>
                ))}
            </ul>
        </ChartFigure>
    );
}
