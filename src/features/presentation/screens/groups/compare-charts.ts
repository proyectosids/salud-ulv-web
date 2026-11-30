// UC-602: cifras y gráficas de la comparación. Salieron de compare-data.tsx y
// compare-progress.tsx para que la exportación use las mismas.
import { ACTIVITY_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import { readValue, type AttributeID } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { pearson } from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import {
    alignedMeans, pairsAt, sharedHistogram, valuesAt, variableLabel, type Observation, type Variable,
} from "../../../../core/application/usecases/groups/compareData";
import {
    groupTotals, metricValue, progressMetrics, type Measure, type ProgressMetric,
} from "../../../../core/application/usecases/groups/compareGroups";
import { countedActivities, recordsOfMembers } from "../../../../core/application/usecases/groups/groupMembers";
import { activityDay, anthroDay, inPeriod, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { contribution, slotTotals, timeSlots } from "../../../../core/application/usecases/groups/groupProgress";
import { inRange, type ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import { numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import { ACTIVITY_TYPES, type ActivityRecord, type ActivityType } from "../../../../core/models/activity-record";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { DonutDatum } from "../../shared/components/donut-chart";
import { decimal } from "../anthropometrics/anthro-plots";
import {
    groupedBarsPlot, linesPlot, normalityByGroupPlot, scatterByGroupPlot, sharedHistogramPlot, trendLinesPlot,
    type Series,
} from "./compare-plots";
import type { CompareRow } from "./compare-table";
import { comparableAttributes, number, type ComparedGroup } from "./compare-types";

type Sets = { observations: Observation[]; data: Observation[] }[];

// Media de cada atributo medido, una celda por grupo.
export function meanRows(sets: Sets, variables: Variable[]): CompareRow[] {
    const position = (id: string) => variables.findIndex((item) => item.id === id);
    return variables.filter((item) => item.measured).map((item) => {
        const at = position(item.id);
        const digits = Math.max(1, item.decimals);
        const percent = item.unit === "%";
        return {
            label: variableLabel(item),
            // La diferencia entre porcentajes se dice en puntos.
            difference: (value) => `${item.format(value, digits)}${percent ? " puntos" : ""}`,
            cells: sets.map((set) => {
                if (set.data.length === 0) return null;
                const { mean } = numericStatistics(valuesAt(set.data, at));
                return { value: mean, text: item.format(mean, digits) };
            }),
        };
    });
}

interface DataInput {
    groups: ComparedGroup[];
    sets: Sets;
    variables: Variable[];
    // Posición del atributo y del que se compara.
    index: number;
    otherIndex: number;
    mode: GroupPeriod;
    period: number;
}

export function compareDataCharts({ groups, sets, variables, index, otherIndex, mode, period }: DataInput) {
    const attribute = variables[index];
    const other = variables[otherIndex];
    const unit = attribute.unit ? ` ${attribute.unit}` : "";
    const format = (value: number) => `${attribute.format(value, Math.max(1, attribute.decimals))}${unit}`;
    const label = variableLabel(attribute);

    // Gráficas.
    const series = alignedMeans(sets.map((set) => set.observations), index, mode, period);
    const line = linesPlot(
        `Lineal · ${label}: promedio por ${series.slot.toLowerCase()}`, series.labels,
        groups.map((group, at) => ({ name: group.name, tone: group.tone, values: series.values[at] })),
        format, series.slot, label,
    );
    const bars = groups.flatMap((group, at) => {
        const { mean } = numericStatistics(valuesAt(sets[at].data, index));
        return mean == null ? [] : [{
            key: String(group.id), label: group.name, tone: group.tone,
            count: Number(mean.toFixed(Math.max(1, attribute.decimals))),
        }];
    }).sort((a, b) => b.count - a.count);
    const values = sets.map((set) => valuesAt(set.data, index));
    const shared = sharedHistogram(values);
    const histogram = shared && sharedHistogramPlot(
        `Histograma · ${label}, en % de cada grupo`, shared, groups, label,
    );
    const correlation = scatterByGroupPlot(
        `Correlación · ${other.label} y ${attribute.label}`,
        groups.map((group, at) => ({
            name: group.name,
            tone: group.tone,
            points: pairsAt(sets[at].data, otherIndex, index).map((pair) => ({
                x: pair.x, y: pair.y, title: `${group.name} · ${pair.item.userCode}: ${decimal(pair.x)} y ${decimal(pair.y)}`,
            })),
        })),
        variableLabel(other), label,
    );
    const coefficients = groups.map((group, at) => {
        const r = pearson(pairsAt(sets[at].data, otherIndex, index));
        return `${group.name}: r = ${r == null ? "—" : r.toFixed(2)}`;
    }).join(" · ");
    // En una semana o un mes la pendiente se dice por día; si no, por mes.
    const daily = mode === "week" || mode === "month";
    const trends = trendLinesPlot(
        `Regresión lineal · ${attribute.label} en el tiempo`,
        groups.map((group, at) => ({
            name: group.name,
            tone: group.tone,
            points: sets[at].data.flatMap((item) => {
                const value = item.values[index];
                return value == null ? [] : [{ time: item.time, value }];
            }),
        })),
        daily, label,
    );
    const normality = normalityByGroupPlot(
        `Normalidad · ${label} (Q-Q)`,
        groups.map((group, at) => ({ name: group.name, tone: group.tone, values: values[at] })), label,
    );

    return { line, bars, histogram, correlation, coefficients, trends, daily, normality };
}

// Actividades que cuentan y totales de cada grupo en el periodo.
export function compareProgressData(
    groups: ComparedGroup[], activities: Record<ActivityType, ActivityRecord[]>, type: ActivityType | null,
    mode: GroupPeriod, period: number,
) {
    // Con grupos de actividad cada uno cuenta la suya.
    const typeOf = (group: ComparedGroup) => type ?? group.activityType!;
    const counted = groups.map((group) => countedActivities(activities[typeOf(group)], group.members));
    const records = counted.map((list) => inPeriod(list, activityDay, mode, period));
    const totals = groups.map((group, index) => groupTotals(records[index], group.members.length, typeOf(group)));
    return { counted, records, totals };
}

export function progressRows(
    type: ActivityType | null, totals: ReturnType<typeof groupTotals>[], measure: Measure,
): CompareRow[] {
    const average = measure === "average";
    // Una fila por cifra; debajo de cada una, la otra medida.
    const row = (metric: ProgressMetric): CompareRow => {
        const [totalDigits, averageDigits] = metric.decimals;
        const active = metric.id === "active";
        const write = (value: number) => {
            if (active && average) return `${number(value, 1)} %`;
            return number(value, average ? averageDigits : totalDigits);
        };
        return {
            label: metric.label,
            difference: (value) => (active && average ? `${number(value, 1)} puntos` : write(value)),
            cells: totals.map((item) => {
                const value = metricValue(metric, item, measure);
                if (value == null) return null;
                const total = metric.total(item);
                const detail = active
                    ? (average ? `${total} de ${item.members}`
                        : `${number((total * 100) / item.members, 1)} % de ${item.members}`)
                    : average ? `total ${number(total, totalDigits)}`
                        : `promedio ${number(total / item.members, averageDigits)}`;
                return { value, text: write(value), detail };
            }),
        };
    };

    return progressMetrics(type).map(row);
}

interface ProgressInput {
    groups: ComparedGroup[];
    activities: Record<ActivityType, ActivityRecord[]>;
    type: ActivityType | null;
    // Actividades del periodo de cada grupo.
    records: ActivityRecord[][];
    measure: Measure;
    mode: GroupPeriod;
    period: number;
}

export function compareProgressCharts({ groups, activities, type, records, measure, mode, period }: ProgressInput) {
    const average = measure === "average";

    // Gráficas: lo que define el aporte; entre grupos de actividad, la distancia.
    const unit = type === "walk" ? "pasos" : "km";
    const name = type === "walk" ? "Pasos" : "Distancia (km)";
    const valueOf = (record: ActivityRecord) =>
        (type ? contribution(record, type) : record.distance / 1000);
    const format = (value: number) => `${number(value, type === "walk" ? 0 : average ? 2 : 1)} ${unit}`;

    const slots = timeSlots(records.flat().map(activityDay), mode, period);
    const series: Series[] = groups.map((group, index) => ({
        name: group.name,
        tone: group.tone,
        values: slotTotals(records[index], slots, valueOf)
            .map((value) => (average ? value / Math.max(1, group.members.length) : value)),
    }));
    const accumulated: Series[] = series.map((item) => ({
        ...item,
        // Un grupo sin actividad en el periodo no se dibuja.
        values: item.values.reduce<(number | null)[]>((sums, value, slot) =>
            [...sums, item.values.every((other) => !other) ? null : (sums[slot - 1] ?? 0) + (value ?? 0)], []),
    }));

    const per = average ? "por integrante" : "del grupo";
    const slotName = mode === "week" ? "día"
        : mode === "month" ? "bloque de 7 días"
        : mode === "all" && /^\d{4}$/.test(slots.labels[0] ?? "") ? "año" : "mes";
    const xTitle = slotName.charAt(0).toUpperCase() + slotName.slice(1);

    const bars = groupedBarsPlot(
        `Barras · ${unit === "km" ? "distancia" : "pasos"} ${per} por ${slotName}`, slots.labels, series, format,
        xTitle, name,
    );
    const line = linesPlot(
        `Lineal · ${unit === "km" ? "distancia acumulada" : "pasos acumulados"} ${per}`, slots.labels, accumulated,
        format, xTitle, name, true,
    );

    // Dona: la parte de cada grupo en la suma de todos (siempre con totales).
    const sums = records.map((list) => list.reduce((sum, record) => sum + valueOf(record), 0));
    const sum = sums.reduce((all, value) => all + value, 0);
    const share: DonutDatum[] = groups.map((group, index) => ({
        key: String(group.id), label: group.name, count: sums[index], tone: group.tone,
    }));

    // Porcentaje por tipo: solo en grupos ULV (uno de actividad cuenta una sola).
    const byType = type == null ? [] : groups.map((group) => ACTIVITY_TYPES.map((other, index): DonutDatum => ({
        key: other,
        label: ACTIVITY_LABELS[other],
        count: inPeriod(countedActivities(activities[other], group.members), activityDay, mode, period).length,
        tone: index === 0 ? "7" : index === 1 ? "4" : "5",
    })));

    return { unit, format, bars, line, sum, share, byType };
}

// Actividades de cada grupo: desde que cada quien entró y con los filtros por modo
// de registro y por valor (`counted`), y las del periodo (`records`).
export function compareActivityRecords(
    groups: ComparedGroup[], activities: Record<ActivityType, ActivityRecord[]>, type: ActivityType | null,
    recordingMode: string, range: ValueRange, mode: GroupPeriod, period: number,
) {
    const ranged = comparableAttributes(type).find((item) => item.id === range.attribute);
    // Desde que cada quien entró y con los filtros por modo de registro y por valor.
    const counted = groups.map((group) => {
        const own = type ?? group.activityType!;
        return countedActivities(activities[own], group.members)
            .filter((record) => own !== "walk" || recordingMode === "" || record.recordingMode === recordingMode)
            .filter((record) => !ranged || inRange(ranged.value(record), { ...range, attribute: ranged.id }));
    });
    const records = counted.map((list) => inPeriod(list, activityDay, mode, period));

    return { counted, records };
}

// Registros antropométricos de cada grupo con el filtro por valor (`own`) y los
// del periodo (`records`).
export function compareAnthroRecords(
    groups: ComparedGroup[], anthro: Anthropometric[], range: ValueRange, mode: GroupPeriod, period: number,
) {
    const own = groups.map((group) => recordsOfMembers(anthro, group.members)
        .filter((record) => inRange(readValue(record, range.attribute as AttributeID), range)));
    const records = own.map((list) => inPeriod(list, anthroDay, mode, period));

    return { own, records };
}
