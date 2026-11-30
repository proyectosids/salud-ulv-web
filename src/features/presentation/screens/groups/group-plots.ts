// UC-501: arma las gráficas del grupo para StatChart. Los cálculos están en core.
import type { GroupPeriod, SeriesPoint } from "../../../../core/application/usecases/groups/groupPeriods";
import type { ProgressBar } from "../../../../core/application/usecases/groups/groupProgress";
import { normalityPoints, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { ActivityType } from "../../../../core/models/activity-record";
import { decimal, spaced, type Plot } from "../anthropometrics/anthro-plots";

export type GroupChartKind = "all" | "line" | "bar" | "histogram" | "correlation" | "regression" | "donut" | "normality";

export const GROUP_CHARTS: { value: GroupChartKind; label: string }[] = [
    { value: "all", label: "Todas" },
    { value: "line", label: "Lineal" },
    { value: "bar", label: "Barras" },
    { value: "histogram", label: "Histograma" },
    { value: "correlation", label: "Correlación" },
    { value: "regression", label: "Regresión lineal" },
    { value: "donut", label: "Dona" },
    { value: "normality", label: "Normalidad" },
];

const number = (value: number, digits: number) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// Cantidad del aporte con su unidad.
export const formatContribution = (value: number, type: ActivityType) =>
    type === "walk" ? `${number(Math.round(value), 0)} pasos` : `${number(value, 1)} km`;

// Para el centro de la dona, donde caben pocas cifras.
export function compactNumber(value: number, type: ActivityType): string {
    if (value >= 1_000_000) return `${number(value / 1_000_000, 2)} M`;
    if (value >= 100_000) return `${number(value / 1000, 0)} mil`;
    return number(value, type === "walk" ? 0 : 1);
}

// Total del grupo por día, bloque de 7 días o mes.
export function progressPlot(bars: ProgressBar[], type: ActivityType, mode: GroupPeriod): Plot | null {
    if (bars.every((bar) => bar.value === 0)) return null;
    // Con cifras grandes (pasos) el eje va en miles para que se lea.
    const thousands = Math.max(...bars.map((bar) => bar.value)) >= 10_000;
    const measure = type === "walk" ? "Pasos" : "Kilómetros";
    const slot = mode === "week" ? "día"
        : mode === "month" ? "bloque de 7 días"
        : mode === "all" && /^\d{4}$/.test(bars[0].label) ? "año" : "mes";

    return {
        title: `Barras · ${measure.toLowerCase()} del grupo por ${slot}`,
        layers: [{
            kind: "bars",
            data: bars.map((bar, x) => ({
                from: x - 0.5, to: x + 0.5, y: thousands ? bar.value / 1000 : bar.value,
                title: `${bar.label}: ${formatContribution(bar.value, type)}`,
            })),
        }],
        xDomain: [-0.5, bars.length - 0.5],
        xTicks: spaced(bars.map((bar, x) => ({ x, label: bar.label })), 12),
        xTitle: slot.charAt(0).toUpperCase() + slot.slice(1),
        yTitle: thousands ? `${measure} (miles)` : measure,
        decimals: true,
    };
}

// Línea de un atributo en el tiempo; los tramos sin datos conservan su lugar.
export function linePlot(
    points: SeriesPoint[], title: string, yTitle: string, xTitle: string, format: (value: number) => string,
): Plot | null {
    const data = points.flatMap(({ label, value }, x) =>
        (value == null ? [] : [{ x, y: value, title: `${label}: ${format(value)}` }]));
    if (data.length === 0) return null;

    return {
        title,
        layers: [{ kind: "line", data }, { kind: "points", data }],
        xDomain: [-0.5, points.length - 0.5],
        xTicks: spaced(points.map(({ label }, x) => ({ x, label })), 8),
        xTitle,
        yTitle,
        fromZero: false,
        decimals: true,
    };
}

// Normalidad (Q-Q): cada valor contra el que esperaría una distribución normal.
export function normalityPlot(values: number[], label: string): Plot | null {
    const { mean, deviation } = numericStatistics(values);
    if (values.length < 3 || mean == null || !deviation) return null;

    const points = normalityPoints(values);
    const limit = Math.max(...points.map((point) => Math.abs(point.x)));
    // La recta de referencia no se sale de los valores observados.
    const from = Math.max(-limit, (Math.min(...values) - mean) / deviation);
    const to = Math.min(limit, (Math.max(...values) - mean) / deviation);
    const marks = Math.floor(limit);

    return {
        title: `Normalidad · ${label} (Q-Q)`,
        layers: [
            { kind: "line", data: [from, to].map((x) => ({ x, y: mean + deviation * x, title: "" })) },
            { kind: "points", data: points.map((point) => ({ ...point, title: decimal(point.y) })) },
        ],
        xDomain: [-limit * 1.05, limit * 1.05],
        xTicks: Array.from({ length: marks * 2 + 1 }, (_, index) => ({ x: index - marks, label: String(index - marks) })),
        xTitle: "Cuantiles teóricos",
        yTitle: label,
        fromZero: false,
        decimals: true,
    };
}
