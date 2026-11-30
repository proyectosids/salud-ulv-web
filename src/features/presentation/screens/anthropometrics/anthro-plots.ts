// UC-302: arma lo que dibuja StatChart. No calcula nada que no esté en core.
import { decimalHistogram, monthlyMeans, pairs, pearson, tidy } from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import {
    attributeInfo, columnLabel, valuesOf, type AttributeID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { linearRegression, normalFrequency, numericStatistics, type Point } from "../../../../core/application/usecases/users/userStatistics";
import { classify } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { DonutDatum } from "../../shared/components/donut-chart";
import type { PlotLayer, StatChart } from "../../shared/components/stat-chart";

export type Plot = Parameters<typeof StatChart>[0];

export const decimal = (value: number, digits = 2) =>
    value.toLocaleString("es-MX", { maximumFractionDigits: digits, useGrouping: false });

// Unas pocas marcas repartidas en el eje X, para que no se encimen.
export const spaced = <T,>(items: T[], maximum = 10) =>
    items.filter((_, index) => index % Math.ceil(items.length / maximum || 1) === 0);

// Siete marcas repartidas entre dos valores, para un eje X numérico.
export function ticks(min: number, max: number) {
    const step = tidy((max - min) / 6 || 1);
    return Array.from({ length: 7 }, (_, index) => {
        const x = min + step * index;
        return { x, label: decimal(x, max - min < 5 ? 2 : 0) };
    });
}

// `data` trae un registro por persona, o todos; `onlyLatest` dice cuál.
export function histogramPlot(data: Anthropometric[], id: AttributeID, onlyLatest: boolean): Plot | null {
    const values = valuesOf(data, id);
    const counted = onlyLatest ? "personas" : "registros";
    if (values.length < 3) return null;
    const info = attributeInfo(id);
    const bins = decimalHistogram(values);
    const domain: [number, number] = [bins[0].from, bins[bins.length - 1].to];
    const { mean, deviation } = numericStatistics(values);

    const layers: PlotLayer[] = [{
        kind: "bars",
        data: bins.map((bin) => ({
            from: bin.from, to: bin.to, y: bin.count,
            title: `De ${decimal(bin.from)} a menos de ${decimal(bin.to)}: ${bin.count} ${counted}`,
        })),
    }];
    // Curva normal sobre el histograma, como en la app.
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
        title: `Histograma · ${columnLabel(info)}`,
        layers,
        xDomain: domain,
        xTicks: spaced(bins.map((bin) => ({ x: bin.from, label: decimal(bin.from) }))),
        xTitle: columnLabel(info),
        yTitle: onlyLatest ? "Personas" : "Registros",
    };
}

// Promedio por mes (recibe todos los registros).
export function monthlyPlot(records: Anthropometric[], id: AttributeID, onlyLatest: boolean): Plot | null {
    const months = monthlyMeans(records, id, onlyLatest);
    const counted = onlyLatest ? "personas" : "registros";
    if (months.length < 2) return null;
    const info = attributeInfo(id);

    return {
        title: `Promedio mensual · ${columnLabel(info)}`,
        layers: [
            {
                kind: "line",
                data: months.map((month) => ({
                    x: month.x, y: month.value,
                    title: `${month.label}: ${decimal(month.value)} (${month.count} ${counted})`,
                })),
            },
            {
                kind: "points",
                data: months.map((month) => ({
                    x: month.x, y: month.value,
                    title: `${month.label}: ${decimal(month.value)} (${month.count} ${counted})`,
                })),
            },
        ],
        xDomain: [-0.5, months[months.length - 1].x + 0.5],
        xTicks: spaced(months.map((month) => ({ x: month.x, label: month.label })), 8),
        xTitle: "Mes",
        yTitle: columnLabel(info),
        fromZero: false,
        decimals: true,
    };
}

// Recta entre los extremos de los datos.
export const fitted = (points: Point[], slope: number, intercept: number) => {
    const xs = points.map((point) => point.x);
    return [Math.min(...xs), Math.max(...xs)].map((x) => ({ x, y: intercept + slope * x, title: "" }));
};

// Correlación (solo puntos) o regresión lineal (puntos y recta) de `y` sobre `x`.
export function scatterPlot(data: Anthropometric[], x: AttributeID, y: AttributeID, regression: boolean): Plot | null {
    const points = pairs(data, x, y);
    const r = pearson(points);
    const line = linearRegression(points);
    if (r == null || line == null) return null;

    const xs = points.map((point) => point.x);
    const margin = (Math.max(...xs) - Math.min(...xs)) * 0.03;
    const domain: [number, number] = [Math.min(...xs) - margin, Math.max(...xs) + margin];
    const dots: PlotLayer = {
        kind: "points",
        data: points.map((point) => ({
            x: point.x, y: point.y, title: `${point.record.userCode}: ${decimal(point.x)} y ${decimal(point.y)}`,
        })),
    };
    const sign = line.slope < 0 ? "−" : "+";

    return {
        title: regression
            ? `Regresión lineal · ${attributeInfo(y).label} = ${decimal(line.intercept)} ${sign} ${decimal(Math.abs(line.slope), 4)} × ${attributeInfo(x).label} (R² = ${decimal(r * r)})`
            : `Correlación · ${attributeInfo(x).label} y ${attributeInfo(y).label} (r = ${decimal(r)})`,
        layers: regression ? [dots, { kind: "line", data: fitted(points, line.slope, line.intercept) }] : [dots],
        xDomain: domain,
        xTicks: ticks(Math.min(...xs), Math.max(...xs)),
        xTitle: columnLabel(attributeInfo(x)),
        yTitle: columnLabel(attributeInfo(y)),
        fromZero: false,
        decimals: true,
    };
}

// UC-602: salió de anthro-statistics.tsx.
// Cuántos registros (o personas) están en Bajo, Normal o Alto.
export function rangeData(data: Anthropometric[], id: AttributeID): DonutDatum[] {
    const measured = data.filter((record) => valuesOf([record], id).length > 0);
    const statuses = measured.map((record) => classify(valuesOf([record], id)[0], id, record.gender));
    const count = (status: string | null) => statuses.filter((value) => value === status).length;

    return [
        { key: "low", label: "Bajo", count: count("Bajo"), tone: "1" },
        { key: "normal", label: "Normal", count: count("Normal"), tone: "6" },
        { key: "high", label: "Alto", count: count("Alto"), tone: "2" },
        { key: "unknown", label: "Sin clasificar (sin género)", count: count(null), tone: "none" },
    ];
}
