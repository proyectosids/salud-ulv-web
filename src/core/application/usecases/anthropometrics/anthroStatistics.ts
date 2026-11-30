// UC-302: cálculos propios de antropometría. Media, mediana, desviación, moda,
// regresión y curva normal se reutilizan de userStatistics.
import type { Anthropometric } from "../../../models/anthropometric";
import { linearRegression, numericStatistics, type Bin, type Point } from "../users/userStatistics";
import { readValue, type AttributeID } from "./anthroFields";
import { latestPerUser } from "./anthroQuery";

// Ancho "redondo" (1, 2, 2.5 o 5 por una potencia de 10).
function niceWidth(raw: number): number {
    if (!(raw > 0)) return 1;
    const power = 10 ** Math.floor(Math.log10(raw));
    return ([1, 2, 2.5, 5, 10].find((value) => value * power >= raw) ?? 10) * power;
}

// Quita el ruido de los decimales (0.7000000000000001).
export const tidy = (value: number) => Number(value.toPrecision(12));

// Intervalos con decimales (regla de Freedman-Diaconis, como en la app).
export function decimalHistogram(values: number[]): Bin[] {
    if (values.length === 0) return [];
    const sorted = [...values].sort((a, b) => a - b);
    const quantile = (q: number) => sorted[Math.round((sorted.length - 1) * q)];
    const iqr = quantile(0.75) - quantile(0.25);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const width = niceWidth((2 * iqr) / Math.cbrt(sorted.length) || (max - min) / 10);
    const start = tidy(Math.floor(min / width) * width);
    const total = Math.floor(tidy((max - start) / width)) + 1;

    return Array.from({ length: total }, (_, index) => {
        const from = tidy(start + index * width);
        const to = tidy(start + (index + 1) * width);
        return { from, to, count: sorted.filter((value) => value >= from && value < to).length };
    });
}

// Correlación de Pearson; null si no hay al menos tres pares o algo no varía.
export function pearson(points: Point[]): number | null {
    const n = points.length;
    if (n < 3) return null;
    const meanX = points.reduce((sum, p) => sum + p.x, 0) / n;
    const meanY = points.reduce((sum, p) => sum + p.y, 0) / n;
    const sx = points.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0);
    const sy = points.reduce((sum, p) => sum + (p.y - meanY) ** 2, 0);
    if (sx === 0 || sy === 0) return null;
    return points.reduce((sum, p) => sum + (p.x - meanX) * (p.y - meanY), 0) / Math.sqrt(sx * sy);
}

// Pares (x, y) de los registros que tienen ambos atributos.
export function pairs(records: Anthropometric[], x: AttributeID, y: AttributeID) {
    return records.flatMap((record) => {
        const a = readValue(record, x);
        const b = readValue(record, y);
        return a == null || b == null ? [] : [{ x: a, y: b, record }];
    });
}

// Mínimos registros para evaluar la normalidad.
export const NORMALITY_MINIMUM = 8;

export interface Normality {
    skewness: number;
    /** Curtosis en exceso: 0 en una normal. */
    kurtosis: number;
    statistic: number;
    p: number;
}

// Prueba de Jarque-Bera (chi cuadrada con 2 grados de libertad).
export function normality(values: number[]): Normality | null {
    const n = values.length;
    if (n < NORMALITY_MINIMUM) return null;
    const mean = values.reduce((sum, value) => sum + value, 0) / n;
    const moment = (order: number) => values.reduce((sum, value) => sum + (value - mean) ** order, 0) / n;
    const m2 = moment(2);
    if (m2 === 0) return null;

    const skewness = moment(3) / m2 ** 1.5;
    const kurtosis = moment(4) / m2 ** 2 - 3;
    const statistic = (n / 6) * (skewness ** 2 + kurtosis ** 2 / 4);
    return { skewness, kurtosis, statistic, p: Math.exp(-statistic / 2) };
}

// "2026-11": el mes local del registro.
function monthKey(instant: string) {
    const date = new Date(instant);
    return date.getFullYear() * 12 + date.getMonth();
}

const monthLabel = (key: number) =>
    new Date(Math.floor(key / 12), key % 12, 1).toLocaleDateString("es-MX", { month: "short", year: "2-digit" });

export interface MonthValue {
    /** Meses desde el primero con datos. */
    x: number;
    label: string;
    value: number;
    count: number;
}

// Promedio de cada mes: con el último registro de cada persona en ese mes, o con
// todos (`onlyLatest` en false). Los meses sin datos no se grafican, pero
// conservan su lugar en el eje.
export function monthlyMeans(records: Anthropometric[], id: AttributeID, onlyLatest = true): MonthValue[] {
    const months = new Map<number, Anthropometric[]>();
    records.forEach((record) => {
        const key = monthKey(record.registeredAt);
        months.set(key, [...(months.get(key) ?? []), record]);
    });
    const keys = [...months.keys()].sort((a, b) => a - b);

    return keys.flatMap((key) => {
        const month = months.get(key)!;
        const values = (onlyLatest ? latestPerUser(month) : month).flatMap((record) => {
            const value = readValue(record, id);
            return value == null ? [] : [value];
        });
        const { mean } = numericStatistics(values);
        return mean == null ? [] : [{ x: key - keys[0], label: monthLabel(key), value: mean, count: values.length }];
    });
}

export interface Trend {
    first: number;
    last: number;
    change: number;
    perMonth: number;
    direction: "Al alza" | "A la baja" | "Estable";
}

// Tendencia de los promedios mensuales; "Estable" si cambió menos del 1 %.
export function trend(months: MonthValue[]): Trend | null {
    const line = linearRegression(months.map((month) => ({ x: month.x, y: month.value })));
    if (!line) return null;

    const first = months[0].value;
    const last = months[months.length - 1].value;
    const total = line.slope * (months[months.length - 1].x - months[0].x);
    const direction = Math.abs(total) < Math.abs(first) * 0.01 ? "Estable" : total > 0 ? "Al alza" : "A la baja";
    return { first, last, change: last - first, perMonth: line.slope, direction };
}

// Evolución de una persona en un atributo, del registro más antiguo al más nuevo.
export function history(records: Anthropometric[], id: AttributeID) {
    return [...records]
        .sort((a, b) => a.registeredAt.localeCompare(b.registeredAt))
        .flatMap((record) => {
            const value = readValue(record, id);
            return value == null ? [] : [{ record, value }];
        });
}
