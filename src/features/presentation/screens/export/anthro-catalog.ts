// UC-602: gráficas que se pueden exportar de Antropometría (las de UC-302).
import {
    attributeInfo, ATTRIBUTES, columnLabel, valuesOf, type AttributeID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { countUsers, latestPerUser } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { groupMeanBars } from "../../../../core/application/usecases/users/groupMeans";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { Group } from "../../../../core/models/group";
import { histogramPlot, monthlyPlot, rangeData, scatterPlot } from "../anthropometrics/anthro-plots";
import { chartTypes, plotChart, type ChartCatalog } from "./chart-catalog";

export const compareOptions = (attributes: { id: string; label: string }[]) =>
    attributes.map((item) => ({ value: item.id, label: item.label }));

export const anthroChartSummary = (records: Anthropometric[], onlyLatest: boolean) =>
    `${countUsers(records)} personas, ${onlyLatest ? "último registro de cada una" : `${records.length} registros`}`;

// `records` ya viene filtrado y buscado.
export function anthroCatalog(
    records: Anthropometric[], groups: Group[] | null, groupID: number | null, onlyLatest: boolean,
    compare: AttributeID,
): ChartCatalog {
    const data = onlyLatest ? latestPerUser(records) : records;
    const counted = onlyLatest ? "personas" : "registros";

    return {
        types: chartTypes("histogram", "bar", "line", "correlation", "regression", "donut"),
        series: ATTRIBUTES.map((item) => ({ id: item.id, label: item.label })),
        initialSeries: ["bmi"],
        build: (type, series) => {
            const id = series as AttributeID;
            const info = attributeInfo(id);
            // Nunca se compara un atributo consigo mismo.
            const other = compare !== id ? compare : id === "weight" ? "height" : "weight";

            if (type === "donut") {
                const ranges = hasRange(id) ? rangeData(data, id) : [];
                return ranges.some((item) => item.count > 0)
                    ? { kind: "donut", title: `${info.label} según rango (${counted})`, data: ranges } : null;
            }
            if (type === "bar") {
                const bars = groups == null ? []
                    : groupMeanBars(data, groups, groupID, (members) => valuesOf(members, id), info.decimals);
                return bars.length > 0
                    ? { kind: "bar", title: `${columnLabel(info)}: promedio por grupo`, data: bars } : null;
            }
            return plotChart(type === "histogram" ? histogramPlot(data, id, onlyLatest)
                : type === "line" ? monthlyPlot(records, id, onlyLatest)
                : scatterPlot(data, other, id, type === "regression"));
        },
    };
}
