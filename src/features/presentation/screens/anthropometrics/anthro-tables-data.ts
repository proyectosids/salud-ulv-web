// UC-602: cifras de las estadísticas avanzadas. Salieron de anthro-tables.tsx para
// que la exportación use las mismas.
import { countUsers } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import {
    attributeInfo, ATTRIBUTES, columnLabel, FIELDS, formatValue, valuesOf,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import {
    monthlyMeans, normality, NORMALITY_MINIMUM, pairs, pearson, trend,
} from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import { modes, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { StatisticsTableData } from "../../shared/components/statistics-table";

export type Kind = "central" | "spread" | "trends" | "correlation" | "normality" | "chi";

export const KINDS: { value: Kind; label: string }[] = [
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
const show = (value: number | null, decimals: number) => formatValue(value, decimals, NONE);
const signed = (value: number, decimals: number) => `${value > 0 ? "+" : ""}${value.toFixed(decimals)}`;

// `data` es lo que se calcula (el último de cada persona, o todos).
export function build(
    kind: Exclude<Kind, "chi">, records: Anthropometric[], data: Anthropometric[], onlyLatest: boolean,
): StatisticsTableData {
    const counted = onlyLatest ? "Personas" : "Registros";
    if (kind === "central") {
        return {
            caption: "Valores medios",
            head: ["Atributo", counted, "Media", "Mediana", "Moda"],
            rows: ATTRIBUTES.map((info) => {
                const values = valuesOf(data, info.id);
                const stats = numericStatistics(values);
                const mode = modes(values);
                return [
                    columnLabel(info), String(values.length),
                    show(stats.mean, digits(info.decimals)), show(stats.median, digits(info.decimals)),
                    mode.length === 0 ? NONE : mode.slice(0, 2).map((value) => value.toFixed(info.decimals)).join(" y "),
                ];
            }),
        };
    }

    if (kind === "spread") {
        return {
            caption: "Dispersión",
            head: ["Atributo", "Desv. estándar", "Varianza", "Mínimo", "Máximo", "Rango", "Coef. de variación"],
            rows: ATTRIBUTES.map((info) => {
                const stats = numericStatistics(valuesOf(data, info.id));
                const decimals = digits(info.decimals);
                const variation = stats.deviation == null || !stats.mean ? null : (stats.deviation * 100) / stats.mean;
                return [
                    columnLabel(info), show(stats.deviation, decimals),
                    // La varianza de valores pequeños (ICC) necesita más decimales.
                    show(stats.deviation == null ? null : stats.deviation ** 2, info.decimals === 2 ? 4 : decimals),
                    show(stats.min, info.decimals), show(stats.max, info.decimals), show(stats.range, info.decimals),
                    variation == null ? NONE : `${variation.toFixed(1)} %`,
                ];
            }),
        };
    }

    if (kind === "trends") {
        return {
            caption: "Tendencias (promedios mensuales)",
            head: ["Atributo", "Primer mes", "Último mes", "Cambio", "Cambio por mes", "Dirección"],
            rows: FIELDS.map((info) => {
                const result = trend(monthlyMeans(records, info.id, onlyLatest));
                const decimals = digits(info.decimals);
                return result == null
                    ? [columnLabel(info), NONE, NONE, NONE, NONE, NONE]
                    : [columnLabel(info), result.first.toFixed(decimals), result.last.toFixed(decimals),
                        signed(result.change, decimals), signed(result.perMonth, decimals + 1), result.direction];
            }),
            note: "Se necesitan al menos dos meses con registros. “Estable” significa que cambió menos del 1 %.",
        };
    }

    if (kind === "correlation") {
        return {
            caption: "Correlaciones (r de Pearson)",
            head: ["Atributo", ...ATTRIBUTES.map((info) => info.label)],
            rows: ATTRIBUTES.map((row) => [
                row.label,
                ...ATTRIBUTES.map((column) =>
                    show(row.id === column.id ? 1 : pearson(pairs(data, column.id, row.id)), 2)),
            ]),
            note: "Va de −1 a 1: cerca de 0 no hay relación lineal. Correlación no implica causa.",
        };
    }

    return {
        caption: "Normalidad (prueba de Jarque-Bera)",
        head: ["Atributo", counted, "Asimetría", "Curtosis (exceso)", "Estadístico", "Valor p", "¿Compatible con normal?"],
        rows: ATTRIBUTES.map((info) => {
            const values = valuesOf(data, info.id);
            const result = normality(values);
            const head = [columnLabel(attributeInfo(info.id)), String(values.length)];
            return result == null
                ? [...head, NONE, NONE, NONE, NONE, NONE]
                : [...head, result.skewness.toFixed(2), result.kurtosis.toFixed(2), result.statistic.toFixed(2),
                    result.p < 0.001 ? "< 0.001" : result.p.toFixed(3), result.p >= 0.05 ? "Sí" : "No"];
        }),
        note: `Se necesitan al menos ${NORMALITY_MINIMUM} ${counted.toLowerCase()}; con pocos datos la prueba es poco fiable. Compatible si p ≥ 0.05.`,
    };
}

// Chi cuadrada supone datos independientes: se avisa cuando no lo son.
export function independenceWarning(data: Anthropometric[]): string | undefined {
    const people = countUsers(data);
    if (data.length === people) return undefined;
    return people === 1
        ? "Son datos de una sola persona: el resultado solo sirve como orientación."
        : "Hay varios registros por persona, así que los datos no son independientes. El resultado es más confiable con «El último de cada persona».";
}
