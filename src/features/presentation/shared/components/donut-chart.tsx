// Dona en SVG (sin dependencias). `tone` elige un color definido en theme.css.
// El marco con título es el compartido (chart-figure).
import type { ChartDatum } from "./bar-chart";
import { ChartFigure } from "./chart-figure";
import "./components.css";

export interface DonutDatum extends ChartDatum {
    tone: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "other" | "none";
}

// Radio y largo de la circunferencia.
const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
// Separación entre porciones.
const GAP = 1.2;

// UC-501: opcionales. `format` escribe las cantidades (con unidad o decimales) y
// `center` cambia lo que va al centro.
interface DonutChartProps {
    title: string;
    data: DonutDatum[];
    format?: (count: number) => string;
    center?: { value: string; caption: string };
}

// Dona con total al centro y leyenda con porcentajes.
export function DonutChart({ title, data, format = String, center }: DonutChartProps) {
    // Total, porcentaje de cada parte y porciones que se dibujan.
    const total = data.reduce((sum, item) => sum + item.count, 0);
    const percentage = (count: number) => (total === 0 ? 0 : Math.round((count * 100) / total));
    const visible = data.filter((item) => item.count > 0);

    return (
        <ChartFigure title={title}>
            <div className="donut">
                <svg viewBox="0 0 100 100" role="img"
                    aria-label={center ? `${title}. ${center.value} ${center.caption}` : `${title}. Total: ${format(total)}`}>
                    {visible.map((item, index) => {
                        // Cada porción es un trazo del círculo: dónde empieza y cuánto mide.
                        const before = visible.slice(0, index).reduce((sum, other) => sum + other.count, 0);
                        const size = (item.count / total) * LENGTH;
                        const gap = visible.length > 1 ? GAP : 0;
                        return (
                            <circle key={item.key} className={`tone-stroke-${item.tone}`}
                                cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="16"
                                strokeDasharray={`${Math.max(size - gap, 0.5)} ${LENGTH}`}
                                strokeDashoffset={-(before / total) * LENGTH}
                                transform="rotate(-90 50 50)">
                                <title>{`${item.label}: ${format(item.count)} (${percentage(item.count)}%)`}</title>
                            </circle>
                        );
                    })}
                    {center ? (
                        <>
                            <text x="50" y="47" textAnchor="middle" className="donut-center">{center.value}</text>
                            <text x="50" y="59" textAnchor="middle" className="donut-caption">{center.caption}</text>
                        </>
                    ) : (
                        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="donut-total">
                            {format(total)}
                        </text>
                    )}
                </svg>
                {/* Leyenda: color, nombre, cantidad y porcentaje. */}
                <ul className="donut-legend">
                    {data.map((item) => (
                        <li key={item.key}>
                            <span className={`legend-dot tone-fill-${item.tone}`} aria-hidden="true" />
                            <span>{item.label}</span>
                            <span>{format(item.count)} · {percentage(item.count)}%</span>
                        </li>
                    ))}
                </ul>
            </div>
        </ChartFigure>
    );
}
