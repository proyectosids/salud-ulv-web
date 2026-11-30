// UC-502: arma para StatChart las gráficas con un color por grupo. Los cálculos
// están en core.
import type { SharedHistogram } from "../../../../core/application/usecases/groups/compareData";
import {
    linearRegression, normalityPoints, numericStatistics, type Point,
} from "../../../../core/application/usecases/users/userStatistics";
import type { PlotLayer, SeriesTone } from "../../shared/components/stat-chart";
import { decimal, fitted, spaced, ticks, type Plot } from "../anthropometrics/anthro-plots";

export interface Series {
    name: string;
    tone: SeriesTone;
    // En el orden de las etiquetas; null = sin dato.
    values: (number | null)[];
}

// Parte de cada tramo que ocupan las barras.
const BAR_SPACE = 0.8;

// Con cifras grandes (pasos) el eje va en miles para que se lea.
function scaleOf(series: Series[], yTitle: string) {
    const maximum = Math.max(0, ...series.flatMap((item) => item.values.map((value) => value ?? 0)));
    return maximum >= 10_000 ? { divide: 1000, title: `${yTitle} (miles)` } : { divide: 1, title: yTitle };
}

const slotTicks = (labels: string[], maximum: number) =>
    spaced(labels.map((label, x) => ({ x, label })), maximum);

// Una barra por grupo en cada tramo.
export function groupedBarsPlot(
    title: string, labels: string[], series: Series[], format: (value: number) => string, xTitle: string, yTitle: string,
): Plot | null {
    if (series.every((item) => item.values.every((value) => !value))) return null;
    const scale = scaleOf(series, yTitle);
    const width = BAR_SPACE / series.length;

    return {
        title,
        layers: series.map((item, position): PlotLayer => ({
            kind: "bars",
            tone: item.tone,
            data: item.values.flatMap((value, x) => {
                const from = x - BAR_SPACE / 2 + position * width;
                return value ? [{
                    from, to: from + width, y: value / scale.divide, title: `${item.name} · ${labels[x]}: ${format(value)}`,
                }] : [];
            }),
        })),
        xDomain: [-0.5, labels.length - 0.5],
        xTicks: slotTicks(labels, 12),
        xTitle,
        yTitle: scale.title,
        decimals: true,
    };
}

// Una línea por grupo; los tramos sin datos conservan su lugar.
export function linesPlot(
    title: string, labels: string[], series: Series[], format: (value: number) => string, xTitle: string, yTitle: string,
    fromZero = false,
): Plot | null {
    if (series.every((item) => item.values.every((value) => value == null))) return null;
    const scale = scaleOf(series, yTitle);

    return {
        title,
        layers: series.flatMap((item): PlotLayer[] => {
            const data = item.values.flatMap((value, x) => (value == null ? [] : [{
                x, y: value / scale.divide, title: `${item.name} · ${labels[x]}: ${format(value)}`,
            }]));
            return data.length === 0 ? [] : [
                { kind: "line", tone: item.tone, data }, { kind: "points", tone: item.tone, data },
            ];
        }),
        xDomain: [-0.5, labels.length - 0.5],
        xTicks: slotTicks(labels, 8),
        xTitle,
        yTitle: scale.title,
        fromZero,
        decimals: true,
    };
}

export function sharedHistogramPlot(
    title: string, histogram: SharedHistogram, groups: { name: string; tone: SeriesTone }[], xTitle: string,
): Plot {
    const { bins, shares } = histogram;
    const domain: [number, number] = [bins[0].from, bins[bins.length - 1].to];

    return {
        title,
        layers: groups.map((group, position): PlotLayer => ({
            kind: "bars",
            tone: group.tone,
            data: bins.flatMap((bin, index) => {
                const space = (bin.to - bin.from) * 0.9;
                const from = bin.from + (bin.to - bin.from) * 0.05 + (position * space) / groups.length;
                const share = shares[position][index];
                return share === 0 ? [] : [{
                    from, to: from + space / groups.length, y: share,
                    title: `${group.name} · de ${decimal(bin.from)} a menos de ${decimal(bin.to)}: ${decimal(share, 1)} %`,
                }];
            }),
        })),
        xDomain: domain,
        xTicks: spaced(bins.map((bin) => ({ x: bin.from, label: decimal(bin.from) }))),
        xTitle,
        yTitle: "% del grupo",
        decimals: true,
    };
}

export interface Cloud {
    name: string;
    tone: SeriesTone;
    points: (Point & { title: string })[];
}

const margins = (xs: number[]) => {
    const min = Math.min(...xs);
    const max = Math.max(...xs);
    const margin = (max - min) * 0.03 || 1;
    return { min, max, domain: [min - margin, max + margin] as [number, number] };
};

export function scatterByGroupPlot(title: string, clouds: Cloud[], xTitle: string, yTitle: string): Plot | null {
    const xs = clouds.flatMap((cloud) => cloud.points.map((point) => point.x));
    if (xs.length < 3) return null;
    const { min, max, domain } = margins(xs);

    return {
        title,
        layers: clouds.map((cloud): PlotLayer => ({ kind: "points", tone: cloud.tone, data: cloud.points })),
        xDomain: domain,
        xTicks: ticks(min, max),
        xTitle,
        yTitle,
        fromZero: false,
        decimals: true,
    };
}

const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.44;

export interface TimeCloud {
    name: string;
    tone: SeriesTone;
    points: { time: number; value: number }[];
}

// La recta de cada grupo contra el tiempo y cuánto cambia por día o por mes.
export function trendLinesPlot(
    title: string, clouds: TimeCloud[], daily: boolean, yTitle: string,
): { plot: Plot; slopes: { name: string; slope: number }[] } | null {
    const times = clouds.flatMap((cloud) => cloud.points.map((point) => point.time));
    if (times.length === 0) return null;
    const start = Math.min(...times);

    const lines = clouds.flatMap((cloud) => {
        const points = cloud.points.map((point) => ({ x: (point.time - start) / DAY_MS, y: point.value }));
        const line = points.length < 3 ? null : linearRegression(points);
        return line == null ? [] : [{ cloud, line, data: fitted(points, line.slope, line.intercept) }];
    });
    if (lines.length === 0) return null;
    const last = Math.max(...lines.flatMap((item) => item.data.map((point) => point.x)), 1);

    return {
        slopes: lines.map(({ cloud, line }) => ({ name: cloud.name, slope: line.slope * (daily ? 1 : MONTH_DAYS) })),
        plot: {
            title,
            layers: lines.map(({ cloud, data }): PlotLayer => ({
                kind: "line", tone: cloud.tone,
                data: data.map((point) => ({ ...point, title: `${cloud.name}: ${decimal(point.y)}` })),
            })),
            xDomain: [-last * 0.03, last * 1.03],
            xTicks: Array.from({ length: 6 }, (_, index) => {
                const x = (last * index) / 5;
                const date = new Date(start + x * DAY_MS);
                return { x, label: date.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit" }) };
            }),
            xTitle: "Fecha",
            yTitle,
            fromZero: false,
            decimals: true,
        },
    };
}

// Q-Q: los valores de cada grupo contra los que esperaría una distribución normal.
export function normalityByGroupPlot(
    title: string, sets: { name: string; tone: SeriesTone; values: number[] }[], yTitle: string,
): Plot | null {
    const usable = sets.flatMap((set) => {
        const { mean, deviation } = numericStatistics(set.values);
        return set.values.length < 3 || mean == null || !deviation ? []
            : [{ ...set, mean, deviation, points: normalityPoints(set.values) }];
    });
    if (usable.length === 0) return null;
    const limit = Math.max(...usable.flatMap((set) => set.points.map((point) => Math.abs(point.x))));
    const marks = Math.floor(limit);

    return {
        title,
        layers: usable.flatMap((set): PlotLayer[] => {
            // La recta de referencia no se sale de los valores observados.
            const from = Math.max(-limit, (Math.min(...set.values) - set.mean) / set.deviation);
            const to = Math.min(limit, (Math.max(...set.values) - set.mean) / set.deviation);
            return [
                {
                    kind: "line", tone: set.tone,
                    data: [from, to].map((x) => ({ x, y: set.mean + set.deviation * x, title: "" })),
                },
                {
                    kind: "points", tone: set.tone,
                    data: set.points.map((point) => ({ ...point, title: `${set.name}: ${decimal(point.y)}` })),
                },
            ];
        }),
        xDomain: [-limit * 1.05, limit * 1.05],
        xTicks: Array.from({ length: marks * 2 + 1 }, (_, index) => ({ x: index - marks, label: String(index - marks) })),
        xTitle: "Cuantiles teóricos",
        yTitle,
        fromZero: false,
        decimals: true,
    };
}
