// UC-502: estadísticas avanzadas de un atributo, con una columna por grupo.
import {
    monthMeans, pairsAt, valuesAt, type Observation, type Variable,
} from "../../../../core/application/usecases/groups/compareData";
import {
    normality, NORMALITY_MINIMUM, pearson, trend,
} from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import { modes, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { CompareCell, CompareRow } from "./compare-table";
import { number, percentText, signed } from "./compare-types";

export type StatisticKind = "central" | "spread" | "trends" | "correlation" | "normality";

export const STATISTIC_KINDS: { value: StatisticKind; label: string }[] = [
    { value: "central", label: "Valores medios" },
    { value: "spread", label: "Dispersión" },
    { value: "trends", label: "Tendencias" },
    { value: "correlation", label: "Correlaciones" },
    { value: "normality", label: "Normalidad" },
];

// Lo de un grupo en el periodo (`observations`) y lo que se calcula (`data`).
export interface StatisticSet {
    observations: Observation[];
    data: Observation[];
}

export interface StatisticTable {
    caption: string;
    rows: CompareRow[];
    showPercent: boolean;
    note?: string;
}

const NONE = "—";

export function buildStatistics(
    kind: StatisticKind, sets: StatisticSet[], variables: Variable[], index: number, onlyLatest: boolean,
    counted: string,
): StatisticTable {
    const variable = variables[index];
    const digits = Math.max(1, variable.decimals);

    // Una fila: lo que se escribe de cada grupo con datos.
    const row = (label: string, cell: (set: StatisticSet) => CompareCell, compare = true): CompareRow => ({
        label, compare, cells: sets.map((set) => (set.data.length === 0 ? null : cell(set))),
    });
    const figure = (value: number | null, text: string): CompareCell =>
        ({ value, text: value == null ? NONE : text });
    const measured = (label: string, read: (values: number[]) => number | null, decimals = digits) =>
        row(label, (set) => {
            const value = read(valuesAt(set.data, index));
            return figure(value, variable.format(value, decimals));
        });
    const text = (label: string, read: (set: StatisticSet) => string) =>
        row(label, (set) => ({ value: null, text: read(set) }), false);

    if (kind === "central") {
        return {
            caption: "Valores medios",
            showPercent: true,
            rows: [
                row(counted, (set) => {
                    const count = valuesAt(set.data, index).length;
                    return { value: count, text: String(count) };
                }),
                measured("Media", (values) => numericStatistics(values).mean),
                measured("Mediana", (values) => numericStatistics(values).median),
                text("Moda", (set) => {
                    // La moda se busca con los decimales que se muestran.
                    const mode = modes(valuesAt(set.data, index)
                        .map((value) => Number(value.toFixed(variable.decimals))));
                    return mode.length === 0 ? NONE : mode.slice(0, 2).map((value) => variable.format(value)).join(" y ");
                }),
            ],
        };
    }

    if (kind === "spread") {
        // Desviación y varianza van en número, aunque el atributo se escriba de otra forma.
        const plain = (label: string, read: (values: number[]) => number | null) => row(label, (set) => {
            const value = read(valuesAt(set.data, index));
            return figure(value, value == null ? NONE : value.toFixed(digits));
        });
        return {
            caption: "Dispersión",
            showPercent: true,
            rows: [
                plain("Desv. estándar", (values) => numericStatistics(values).deviation),
                plain("Varianza", (values) => {
                    const { deviation } = numericStatistics(values);
                    return deviation == null ? null : deviation ** 2;
                }),
                measured("Mínimo", (values) => numericStatistics(values).min, variable.decimals),
                measured("Máximo", (values) => numericStatistics(values).max, variable.decimals),
                measured("Rango", (values) => numericStatistics(values).range, variable.decimals),
                text("Coef. de variación", (set) => {
                    const { mean, deviation } = numericStatistics(valuesAt(set.data, index));
                    return deviation == null || !mean ? NONE : `${number((deviation * 100) / mean, 1)} %`;
                }),
            ],
        };
    }

    if (kind === "trends") {
        // Las tendencias usan las observaciones del periodo, mes por mes.
        const results = sets.map((set) => trend(monthMeans(set.observations, index, onlyLatest)));
        const of = (label: string, read: (result: NonNullable<ReturnType<typeof trend>>) => string) => ({
            label,
            compare: false,
            cells: results.map((result) => ({ value: null, text: result == null ? NONE : read(result) })),
        });
        const plain = (value: number) => value.toFixed(digits);
        return {
            caption: "Tendencias (promedios mensuales)",
            showPercent: false,
            rows: [
                of("Primer mes", (result) => variable.format(result.first, digits)),
                of("Último mes", (result) => variable.format(result.last, digits)),
                of("Cambio", (result) => signed(result.change, plain)),
                of("% de cambio", (result) =>
                    percentText(result.first === 0 ? null : (result.change * 100) / Math.abs(result.first))),
                of("Cambio por mes", (result) => signed(result.perMonth, (value) => value.toFixed(digits + 1))),
                of("Dirección", (result) => result.direction),
            ],
            note: "Se necesitan al menos dos meses con datos. “Estable” significa que cambió menos del 1 %.",
        };
    }

    if (kind === "correlation") {
        return {
            caption: "Correlaciones (r de Pearson)",
            showPercent: false,
            rows: variables.flatMap((other, position) => (position === index ? [] : [
                text(other.label, (set) => {
                    const r = pearson(pairsAt(set.data, position, index));
                    return r == null ? NONE : r.toFixed(2);
                }),
            ])),
            note: "Va de −1 a 1: cerca de 0 no hay relación lineal. Correlación no implica causa.",
        };
    }

    const results = sets.map((set) => {
        const values = valuesAt(set.data, index);
        return { count: values.length, result: normality(values) };
    });
    const of = (label: string, read: (result: NonNullable<ReturnType<typeof normality>>) => string) => ({
        label,
        compare: false,
        cells: results.map(({ result }) => ({ value: null, text: result == null ? NONE : read(result) })),
    });
    return {
        caption: "Normalidad (prueba de Jarque-Bera)",
        showPercent: false,
        rows: [
            { label: counted, compare: false, cells: results.map(({ count }) => ({ value: null, text: String(count) })) },
            of("Asimetría", (result) => result.skewness.toFixed(2)),
            of("Curtosis (exceso)", (result) => result.kurtosis.toFixed(2)),
            of("Estadístico", (result) => result.statistic.toFixed(2)),
            of("Valor p", (result) => (result.p < 0.001 ? "< 0.001" : result.p.toFixed(3))),
            of("¿Compatible con normal?", (result) => (result.p >= 0.05 ? "Sí" : "No")),
        ],
        note: `Se necesitan al menos ${NORMALITY_MINIMUM} datos por grupo; con pocos la prueba es poco fiable. Compatible si p ≥ 0.05.`,
    };
}
