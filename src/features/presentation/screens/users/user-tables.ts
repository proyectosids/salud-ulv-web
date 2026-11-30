// UC-202: tablas de cambios entre fechas y estadísticas avanzadas de una persona.
import { normality, NORMALITY_MINIMUM, pearson, trend } from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import {
    measureLabel, measurePairs, measureValues, timeMeans, type Dataset, type Entry,
} from "../../../../core/application/usecases/users/personData";
import { fullDay, type ViewMode } from "../../../../core/application/usecases/users/userPeriods";
import { modes, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { StatisticsTableData } from "../../shared/components/statistics-table";

// "chi" no es una de estas tablas: tiene su propia vista.
export type StatisticKind = "central" | "spread" | "trends" | "correlation" | "normality" | "chi";

export const STATISTIC_KINDS: { value: StatisticKind; label: string }[] = [
    { value: "central", label: "Valores medios" },
    { value: "spread", label: "Dispersión" },
    { value: "trends", label: "Tendencias" },
    { value: "correlation", label: "Correlaciones" },
    { value: "normality", label: "Normalidad" },
    { value: "chi", label: "Chi cuadrada" },
];

const NONE = "—";

// Decimales de una cifra calculada: al menos uno.
const digits = (decimals: number) => Math.max(1, decimals);
const signed = (value: number | null, decimals: number) =>
    value == null ? NONE : `${value > 0 ? "+" : ""}${value.toFixed(decimals)}`;
const percent = (change: number | null, base: number | null) =>
    change == null || !base ? NONE : `${signed((change * 100) / base, 1)} %`;

// Clasificación del último valor frente al rango normal.
export function rangeStatus(value: number | null, range: { min: number; max: number } | null): string {
    if (!range) return "Sin rango";
    if (value == null) return NONE;
    return value < range.min ? "Bajo" : value > range.max ? "Alto" : "Normal";
}

// Datos individuales: del primero al último.
export function firstToLast(dataset: Dataset, entries: Entry[], anthro: boolean): StatisticsTableData {
    const dates = entries.length === 0 ? "" : ` (${fullDay(entries[0].day)} a ${fullDay(entries[entries.length - 1].day)})`;

    return {
        caption: `Cambios entre ${anthro ? "el primer y el último registro" : "la primera y la última actividad"}${dates}`,
        head: ["Atributo", "Primero", "Último", "Cambio", "Cambio %", "Media", "Mínimo", "Máximo",
            ...(anthro ? ["Rango actual"] : [])],
        rows: dataset.measures.map((measure, index) => {
            const values = measureValues(entries, index);
            const stats = numericStatistics(values);
            const first = values.length ? values[0] : null;
            const last = values.length ? values[values.length - 1] : null;
            const change = values.length > 1 ? last! - first! : null;
            return [
                measureLabel(measure), measure.format(first), measure.format(last),
                signed(change, measure.decimals), percent(change, first),
                measure.format(stats.mean, digits(measure.decimals)),
                measure.format(stats.min), measure.format(stats.max),
                ...(anthro ? [rangeStatus(last, measure.range)] : []),
            ];
        }),
    };
}

// Resumen de un periodo y su cambio contra el periodo anterior.
export function periodSummary(dataset: Dataset, entries: Entry[], previous: Entry[]): StatisticsTableData {
    return {
        caption: "Resumen del periodo y cambios contra el anterior",
        head: ["Atributo", "Total", "Media", "Mínimo", "Máximo", "Media anterior", "Cambio de la media", "Cambio %"],
        rows: dataset.measures.map((measure, index) => {
            const values = measureValues(entries, index);
            const stats = numericStatistics(values);
            const before = numericStatistics(measureValues(previous, index)).mean;
            const change = stats.mean == null || before == null ? null : stats.mean - before;
            const total = measure.additive && values.length ? values.reduce((sum, value) => sum + value, 0) : null;
            return [
                measureLabel(measure), measure.format(total),
                measure.format(stats.mean, digits(measure.decimals)),
                measure.format(stats.min), measure.format(stats.max),
                measure.format(before, digits(measure.decimals)),
                signed(change, digits(measure.decimals)), percent(change, before),
            ];
        }),
        note: "El total solo aplica a lo que se puede sumar. Sin datos en el periodo anterior no hay cambio.",
    };
}

export function statisticsTable(
    kind: Exclude<StatisticKind, "chi">, dataset: Dataset, entries: Entry[], mode: ViewMode,
): StatisticsTableData {
    const { measures } = dataset;

    if (kind === "central") {
        return {
            caption: "Valores medios",
            head: ["Atributo", "Datos", "Media", "Mediana", "Moda"],
            rows: measures.map((measure, index) => {
                const values = measureValues(entries, index);
                const stats = numericStatistics(values);
                // La moda se busca con los decimales que se muestran.
                const mode = modes(values.map((value) => Number(value.toFixed(measure.decimals))));
                return [
                    measureLabel(measure), String(values.length),
                    measure.format(stats.mean, digits(measure.decimals)),
                    measure.format(stats.median, digits(measure.decimals)),
                    mode.length === 0 ? NONE : mode.slice(0, 2).map((value) => measure.format(value)).join(" y "),
                ];
            }),
            note: "Los datos faltantes no se cuentan.",
        };
    }

    if (kind === "spread") {
        return {
            caption: "Dispersión",
            head: ["Atributo", "Desv. estándar", "Varianza", "Mínimo", "Máximo", "Rango", "Coef. de variación"],
            rows: measures.map((measure, index) => {
                const stats = numericStatistics(measureValues(entries, index));
                const decimals = digits(measure.decimals);
                const show = (value: number | null, places = decimals) => (value == null ? NONE : value.toFixed(places));
                return [
                    measureLabel(measure), show(stats.deviation),
                    // La varianza de valores pequeños (ICC) necesita más decimales.
                    show(stats.deviation == null ? null : stats.deviation ** 2, measure.decimals === 2 ? 4 : decimals),
                    measure.format(stats.min), measure.format(stats.max), measure.format(stats.range),
                    stats.deviation == null || !stats.mean ? NONE : `${((stats.deviation * 100) / stats.mean).toFixed(1)} %`,
                ];
            }),
        };
    }

    if (kind === "trends") {
        const unit = mode === "week" || mode === "month" ? "día" : "mes";
        return {
            caption: `Tendencias (promedios por ${unit})`,
            head: ["Atributo", `Primer ${unit}`, `Último ${unit}`, "Cambio", `Cambio por ${unit}`, "Dirección"],
            rows: measures.map((measure, index) => {
                const result = trend(timeMeans(entries, index, mode));
                const decimals = digits(measure.decimals);
                return result == null
                    ? [measureLabel(measure), NONE, NONE, NONE, NONE, NONE]
                    : [measureLabel(measure), measure.format(result.first, decimals),
                        measure.format(result.last, decimals), signed(result.change, decimals),
                        signed(result.perMonth, decimals + 1), result.direction];
            }),
            note: `Se necesitan al menos dos ${unit === "día" ? "días" : "meses"} con datos. “Estable” significa que cambió menos del 1 %.`,
        };
    }

    if (kind === "correlation") {
        return {
            caption: "Correlaciones (r de Pearson)",
            head: ["Atributo", ...measures.map((measure) => measure.label)],
            rows: measures.map((row, y) => [
                row.label,
                ...measures.map((_, x) => {
                    const r = x === y
                        ? (measureValues(entries, y).length > 0 ? 1 : null)
                        : pearson(measurePairs(entries, x, y));
                    return r == null ? NONE : r.toFixed(2);
                }),
            ]),
            note: "Va de −1 a 1: cerca de 0 no hay relación lineal. Correlación no implica causa.",
        };
    }

    return {
        caption: "Normalidad (prueba de Jarque-Bera)",
        head: ["Atributo", "Datos", "Asimetría", "Curtosis (exceso)", "Estadístico", "Valor p", "¿Compatible con normal?"],
        rows: measures.map((measure, index) => {
            const values = measureValues(entries, index);
            const result = normality(values);
            const start = [measureLabel(measure), String(values.length)];
            return result == null
                ? [...start, NONE, NONE, NONE, NONE, NONE]
                : [...start, result.skewness.toFixed(2), result.kurtosis.toFixed(2), result.statistic.toFixed(2),
                    result.p < 0.001 ? "< 0.001" : result.p.toFixed(3), result.p >= 0.05 ? "Sí" : "No"];
        }),
        note: `Se necesitan al menos ${NORMALITY_MINIMUM} datos; con pocos la prueba es poco fiable. Compatible si p ≥ 0.05.`,
    };
}
