// UC-602: gráficas que se pueden exportar de Actividad física (las de Ejercicios).
import {
    attributeLabel, CATEGORIES, countPeople, latestPerPerson, statAttributes, valuesOf, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { groupMeanBars } from "../../../../core/application/usecases/users/groupMeans";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Group } from "../../../../core/models/group";
import { categorySlices, histogramPlot, monthlyPlot, scatterPlot } from "../exercises/activity-plots";
import { chartTypes, plotChart, type ChartCatalog } from "./chart-catalog";

export const activityChartSummary = (records: ActivityRecord[], onlyLatest: boolean) =>
    `${countPeople(records)} personas, ${onlyLatest ? "última actividad de cada una" : `${records.length} actividades`}`;

// `records` ya viene filtrado y buscado.
export function activityCatalog(
    type: ActivityType, records: ActivityRecord[], groups: Group[] | null, groupID: number | null,
    onlyLatest: boolean, compare: string, category: CategoryID,
): ChartCatalog {
    const data = onlyLatest ? latestPerPerson(records) : records;
    const attributes = statAttributes(type);
    const find = (id: string) => attributes.find((item) => item.id === id);

    return {
        types: chartTypes("histogram", "bar", "line", "correlation", "regression", "donut"),
        series: attributes.map((item) => ({ id: item.id, label: item.label })),
        initialSeries: ["distance"],
        build: (chart, series) => {
            const attribute = find(series)!;
            // Nunca se compara un atributo consigo mismo.
            const other = (compare !== series ? find(compare) : undefined)
                ?? find(series === "durationMs" ? "distance" : "durationMs")!;

            if (chart === "donut") {
                return data.length > 0 ? {
                    kind: "donut", title: `Actividades por ${CATEGORIES[category].label.toLowerCase()}`,
                    data: categorySlices(data, category),
                } : null;
            }
            if (chart === "bar") {
                const bars = groups == null ? [] : groupMeanBars(data, groups, groupID,
                    (members) => valuesOf(members, attribute), attribute.decimals);
                return bars.length > 0
                    ? { kind: "bar", title: `${attributeLabel(attribute)}: promedio por grupo`, data: bars } : null;
            }
            return plotChart(chart === "histogram" ? histogramPlot(data, attribute)
                : chart === "line" ? monthlyPlot(records, attribute, onlyLatest)
                : scatterPlot(data, other, attribute, chart === "regression"));
        },
    };
}
