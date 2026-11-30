// UC-202: arma las gráficas de una persona para StatChart, como en Ejercicios.
import { decimalHistogram, pearson } from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import {
    measureLabel, measurePairs, measureValues, slotValues, type Dataset, type Entry,
} from "../../../../core/application/usecases/users/personData";
import { shortDay, type ViewMode } from "../../../../core/application/usecases/users/userPeriods";
import { linearRegression, normalFrequency, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { PlotLayer } from "../../shared/components/stat-chart";
import { decimal, fitted, spaced, ticks, type Plot } from "../anthropometrics/anthro-plots";

export interface PlotContext {
    dataset: Dataset;
    // Los datos de la vista: todos, o los del periodo elegido.
    entries: Entry[];
    mode: ViewMode;
    // Periodo elegido (solo si `mode` no es "each").
    period: number;
    // Posición en `measures` del atributo y del que se compara.
    attribute: number;
    other: number;
    // "Actividad" o "Registro".
    noun: string;
}

// Mínimo de datos para histograma, correlación y regresión.
const MINIMUM = 3;

// Milisegundos de un día y de un mes en promedio.
const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.44;

const rangeBand = (range: { min: number; max: number } | null): [number, number] | undefined =>
    range ? [range.min, range.max] : undefined;

// Lineal y barras: un punto por registro, o por día (mes) del periodo.
export function seriesPlot(context: PlotContext, kind: "line" | "bar"): Plot | null {
    const { dataset, entries, mode, period, attribute, noun } = context;
    const measure = dataset.measures[attribute];
    const unit = measure.unit ? ` ${measure.unit}` : "";

    const items = mode === "each"
        ? entries.flatMap((entry) => {
            const value = entry.values[attribute];
            return value == null ? [] : [{ label: shortDay(entry.day), value }];
        })
        : slotValues(entries, attribute, measure.additive, mode, period);

    // Cada elemento conserva su lugar en el eje aunque no tenga dato.
    const points = items.flatMap(({ label, value }, x) => (value == null ? [] : [{
        x, y: value, title: `${label}: ${measure.format(value)}${unit}`,
    }]));
    if (points.length === 0) return null;

    const per = mode === "each" ? "" :
        ` · ${measure.additive ? "total" : "promedio"} por ${mode === "year" ? "mes" : "día"}`;
    const kindName = kind === "bar" ? "Barras" : "Lineal";

    return {
        title: `${kindName} · ${measureLabel(measure)}${per}`,
        layers: kind === "bar"
            ? [{ kind: "bars", data: points.map((p) => ({ from: p.x - 0.5, to: p.x + 0.5, y: p.y, title: p.title })) }]
            : [{ kind: "line", data: points }, { kind: "points", data: points }],
        // Las barras parten de cero para no exagerar las diferencias.
        fromZero: kind === "bar",
        decimals: true,
        // Los totales de un periodo no se comparan con el rango de una medición.
        band: rangeBand(measure.range),
        xDomain: [-0.5, items.length - 0.5],
        xTicks: spaced(items.map(({ label }, x) => ({ x, label })), 8),
        xTitle: mode === "each" ? noun : mode === "year" ? "Mes" : "Día",
        yTitle: measureLabel(measure),
    };
}

export function histogramPlot({ dataset, entries, attribute }: PlotContext): Plot | null {
    const measure = dataset.measures[attribute];
    const values = measureValues(entries, attribute);
    if (values.length < MINIMUM) return null;
    const bins = decimalHistogram(values);
    const domain: [number, number] = [bins[0].from, bins[bins.length - 1].to];
    const { mean, deviation } = numericStatistics(values);

    const layers: PlotLayer[] = [{
        kind: "bars",
        data: bins.map((bin) => ({
            from: bin.from, to: bin.to, y: bin.count,
            title: `De ${decimal(bin.from)} a menos de ${decimal(bin.to)}: ${bin.count}`,
        })),
    }];
    // Curva normal sobre el histograma.
    if (mean != null && deviation != null && deviation > 0) {
        const width = bins[0].to - bins[0].from;
        layers.push({
            kind: "line",
            data: Array.from({ length: 61 }, (_, index) => {
                const x = domain[0] + ((domain[1] - domain[0]) * index) / 60;
                return { x, y: normalFrequency(x, mean, deviation, values.length, width), title: "" };
            }),
        });
    }

    return {
        title: `Histograma · ${measureLabel(measure)}`,
        layers,
        xDomain: domain,
        xTicks: spaced(bins.map((bin) => ({ x: bin.from, label: decimal(bin.from) })), 8),
        xTitle: measureLabel(measure),
        yTitle: "Frecuencia",
    };
}

export function correlationPlot({ dataset, entries, attribute, other }: PlotContext): Plot | null {
    const x = dataset.measures[other];
    const y = dataset.measures[attribute];
    const points = measurePairs(entries, other, attribute);
    const r = pearson(points);
    if (r == null) return null;

    const xs = points.map((point) => point.x);
    const margin = (Math.max(...xs) - Math.min(...xs)) * 0.03;

    return {
        title: `Correlación · ${x.label} y ${y.label} (r = ${decimal(r)})`,
        layers: [{
            kind: "points",
            data: points.map((point) => ({
                x: point.x, y: point.y,
                title: `${shortDay(point.entry.day)}: ${decimal(point.x)} y ${decimal(point.y)}`,
            })),
        }],
        xDomain: [Math.min(...xs) - margin, Math.max(...xs) + margin],
        xTicks: ticks(Math.min(...xs), Math.max(...xs)),
        xTitle: measureLabel(x),
        yTitle: measureLabel(y),
        fromZero: false,
        decimals: true,
    };
}

// Regresión del atributo contra el tiempo.
export function regressionPlot({ dataset, entries, mode, attribute }: PlotContext): Plot | null {
    const measure = dataset.measures[attribute];
    const unit = measure.unit ? ` ${measure.unit}` : "";
    const known = entries.filter((entry) => entry.values[attribute] != null);
    if (known.length < MINIMUM) return null;

    const start = known[0].time;
    const points = known.map((entry) => ({
        x: (entry.time - start) / DAY_MS,
        y: entry.values[attribute]!,
        title: `${shortDay(entry.day)}: ${measure.format(entry.values[attribute])}${unit}`,
    }));
    const line = linearRegression(points);
    if (!line) return null;

    // En una semana o un mes la pendiente se dice por día; si no, por mes.
    const daily = mode === "week" || mode === "month";
    const slope = line.slope * (daily ? 1 : MONTH_DAYS);
    const last = points[points.length - 1].x;

    return {
        title: `Regresión lineal · ${measure.label}: ${slope > 0 ? "+" : ""}${decimal(slope, measure.decimals + 1)}${unit} por ${daily ? "día" : "mes"}`,
        layers: [
            { kind: "points", data: points },
            { kind: "line", data: fitted(points, line.slope, line.intercept) },
        ],
        xDomain: [-last * 0.03, last * 1.03],
        xTicks: Array.from({ length: 6 }, (_, index) => {
            const x = (last * index) / 5;
            const date = new Date(start + x * DAY_MS);
            return { x, label: date.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit" }) };
        }),
        xTitle: "Fecha",
        yTitle: measureLabel(measure),
        fromZero: false,
        decimals: true,
        band: rangeBand(measure.range),
    };
}
