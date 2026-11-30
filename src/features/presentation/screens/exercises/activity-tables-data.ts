// UC-602: cifras de las estadísticas avanzadas. Salieron de activity-tables.tsx
// para que la exportación use las mismas.
import {
    attributeLabel, countPeople, formatStat, monthlyMeans, pairs, statAttributes, valuesOf,
} from "../../../../core/application/usecases/activities/activityStatistics";
import {
    normality, NORMALITY_MINIMUM, pearson, trend,
} from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import { modes, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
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
const show = (value: number | null, decimals: number) => (value == null ? NONE : value.toFixed(decimals));

// `data` es lo que se calcula (todas las actividades, o la última de cada persona).
export function build(
    kind: Exclude<Kind, "chi">, records: ActivityRecord[], data: ActivityRecord[], type: ActivityType,
    onlyLatest: boolean,
): StatisticsTableData {
    const attributes = statAttributes(type);

    if (kind === "central") {
        return {
            caption: "Valores medios",
            head: ["Atributo", "Registros", "Media", "Mediana", "Moda"],
            rows: attributes.map((attribute) => {
                const values = valuesOf(data, attribute);
                const stats = numericStatistics(values);
                // La moda se busca con los decimales que se muestran.
                const mode = modes(values.map((value) => Number(value.toFixed(attribute.decimals))));
                return [
                    attributeLabel(attribute), String(values.length),
                    formatStat(attribute, stats.mean, digits(attribute.decimals)),
                    formatStat(attribute, stats.median, digits(attribute.decimals)),
                    mode.length === 0 ? NONE : mode.slice(0, 2).map((value) => formatStat(attribute, value)).join(" y "),
                ];
            }),
            note: `${onlyLatest ? "Se usa la última actividad de cada persona" : "Cada actividad cuenta como un dato"}. Los datos faltantes no se cuentan.`,
        };
    }

    if (kind === "spread") {
        return {
            caption: "Dispersión",
            head: ["Atributo", "Desv. estándar", "Varianza", "Mínimo", "Máximo", "Rango", "Coef. de variación"],
            rows: attributes.map((attribute) => {
                const stats = numericStatistics(valuesOf(data, attribute));
                const decimals = digits(attribute.decimals);
                const variation = stats.deviation == null || !stats.mean ? null : (stats.deviation * 100) / stats.mean;
                return [
                    attributeLabel(attribute), show(stats.deviation, decimals),
                    show(stats.deviation == null ? null : stats.deviation ** 2, decimals),
                    formatStat(attribute, stats.min), formatStat(attribute, stats.max),
                    formatStat(attribute, stats.range),
                    variation == null ? NONE : `${variation.toFixed(1)} %`,
                ];
            }),
            note: "El ritmo en desviación y varianza va en minutos con decimales.",
        };
    }

    if (kind === "trends") {
        return {
            caption: "Tendencias (promedios mensuales)",
            head: ["Atributo", "Primer mes", "Último mes", "Cambio", "Cambio por mes", "Dirección"],
            // La edad no es una medida de la actividad.
            rows: attributes.filter((attribute) => attribute.id !== "age").map((attribute) => {
                const result = trend(monthlyMeans(records, attribute, onlyLatest));
                const decimals = digits(attribute.decimals);
                const signed = (value: number, places: number) => `${value > 0 ? "+" : ""}${value.toFixed(places)}`;
                return result == null
                    ? [attributeLabel(attribute), NONE, NONE, NONE, NONE, NONE]
                    : [attributeLabel(attribute), formatStat(attribute, result.first, decimals),
                        formatStat(attribute, result.last, decimals), signed(result.change, decimals),
                        signed(result.perMonth, decimals + 1), result.direction];
            }),
            note: "Se necesitan al menos dos meses con actividades. “Estable” significa que cambió menos del 1 %.",
        };
    }

    if (kind === "correlation") {
        return {
            caption: "Correlaciones (r de Pearson)",
            head: ["Atributo", ...attributes.map((attribute) => attribute.label)],
            rows: attributes.map((row) => [
                row.label,
                ...attributes.map((column) => show(
                    row.id === column.id
                        ? (valuesOf(data, row).length > 0 ? 1 : null)
                        : pearson(pairs(data, column, row)),
                    2)),
            ]),
            note: "Va de −1 a 1: cerca de 0 no hay relación lineal. Correlación no implica causa.",
        };
    }

    return {
        caption: "Normalidad (prueba de Jarque-Bera)",
        head: ["Atributo", "Registros", "Asimetría", "Curtosis (exceso)", "Estadístico", "Valor p",
            "¿Compatible con normal?"],
        rows: attributes.map((attribute) => {
            const values = valuesOf(data, attribute);
            const result = normality(values);
            const head = [attributeLabel(attribute), String(values.length)];
            return result == null
                ? [...head, NONE, NONE, NONE, NONE, NONE]
                : [...head, result.skewness.toFixed(2), result.kurtosis.toFixed(2), result.statistic.toFixed(2),
                    result.p < 0.001 ? "< 0.001" : result.p.toFixed(3), result.p >= 0.05 ? "Sí" : "No"];
        }),
        note: `Se necesitan al menos ${NORMALITY_MINIMUM} datos; con pocos la prueba es poco fiable. Compatible si p ≥ 0.05.`,
    };
}

// Chi cuadrada supone datos independientes: se avisa cuando no lo son.
export function independenceWarning(data: ActivityRecord[]): string | undefined {
    const people = countPeople(data);
    if (data.length === people) return undefined;
    return people === 1
        ? "Son datos de una sola persona: el resultado solo sirve como orientación."
        : "Hay varias actividades por persona, así que los datos no son independientes. El resultado es más confiable con «La última de cada persona».";
}
