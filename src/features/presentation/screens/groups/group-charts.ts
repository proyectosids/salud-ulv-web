// UC-602: lo que grafica la consulta de un grupo. Salió de group-progress.tsx,
// group-activity.tsx y group-anthro.tsx para que la exportación use lo mismo.
import { ACTIVITY_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import {
    attributeLabel, CATEGORIES, valuesOf as activityValues, type CategoryID, type StatAttribute,
} from "../../../../core/application/usecases/activities/activityStatistics";
import {
    columnLabel, attributeInfo, FIELDS, valuesOf as anthroValues, type AttributeID, type FieldID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { countedActivities } from "../../../../core/application/usecases/groups/groupMembers";
import { activityDay, inPeriod, timeSeries, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import {
    contributionByGroup, contributionByMember, effortOf, progressBars, rankMembers, topSlices,
} from "../../../../core/application/usecases/groups/groupProgress";
import { groupMeanBars } from "../../../../core/application/usecases/users/groupMeans";
import { UNASSIGNED_KEY } from "../../../../core/application/usecases/users/groupSummary";
import { activityDataset, anthroDataset, measureLabel } from "../../../../core/application/usecases/users/personData";
import { ACTIVITY_TYPES, type ActivityRecord, type ActivityType } from "../../../../core/models/activity-record";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { Group } from "../../../../core/models/group";
import type { GroupMember } from "../../../../core/models/group-membership";
import type { DonutDatum } from "../../shared/components/donut-chart";
import { histogramPlot as anthroHistogram, monthlyPlot, scatterPlot as anthroScatter } from "../anthropometrics/anthro-plots";
import { histogramPlot as activityHistogram, scatterPlot as activityScatter } from "../exercises/activity-plots";
import { regressionPlot } from "../users/user-plots";
import { linePlot, normalityPlot, progressPlot } from "./group-plots";
import { rangeSlices } from "./range-slices";

// Colores de la dona de aporte: hasta ocho y lo demás en gris.
const TONES = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

interface ProgressInput {
    members: GroupMember[];
    activities: Record<ActivityType, ActivityRecord[]>;
    type: ActivityType;
    mode: GroupPeriod;
    period: number;
    groups: Group[];
    groupID: number | null;
    isActivityGroup: boolean;
}

export function groupProgressCharts({
    members, activities, type, mode, period, groups, groupID, isActivityGroup,
}: ProgressInput) {
    // Lo que cuenta de cada tipo: desde que cada quien entró y del periodo.
    const counted = countedActivities(activities[type], members);
    const records = inPeriod(counted, activityDay, mode, period);
    const ranking = rankMembers(members, records, type);
    const effort = effortOf(records, type);

    const bars = records.length > 0 ? progressPlot(progressBars(records, type, mode, period), type, mode) : null;

    // Con subáreas se reparte por área; sin ellas (o en actividad), por integrante.
    const byArea = !isActivityGroup && (groupID == null || groups.some((group) => group.parentGroupID === groupID));
    const slices = byArea
        ? topSlices(contributionByGroup(ranking, groups, groupID), "grupos")
        : topSlices(contributionByMember(ranking), "integrantes");
    const contributionData: DonutDatum[] = slices.map((slice, index) => ({
        key: slice.key,
        label: slice.label,
        count: slice.value,
        tone: slice.key === "resto" ? "other" : slice.key === UNASSIGNED_KEY ? "none" : TONES[index] ?? "other",
    }));
    const contributionTitle = !byArea ? "Dona · aporte por integrante"
        : groupID == null ? "Dona · aporte por vicerrectoría, dirección o escuela" : "Dona · aporte por área";

    // Porcentaje por tipo: cuenta actividades de los tres tipos. En un grupo de
    // actividad solo cuenta la suya, así que no aplica.
    const byType: DonutDatum[] = isActivityGroup ? [] : ACTIVITY_TYPES.map((other, index) => ({
        key: other,
        label: ACTIVITY_LABELS[other],
        count: other === type ? records.length
            : inPeriod(countedActivities(activities[other], members), activityDay, mode, period).length,
        tone: TONES[index],
    }));
    const hasTypes = byType.some((slice) => slice.count > 0);

    return { counted, records, ranking, effort, bars, contributionTitle, contributionData, byType, hasTypes };
}

interface ActivityInput {
    // Actividades del periodo y las que se calculan (todas o la última de cada quien).
    records: ActivityRecord[];
    data: ActivityRecord[];
    type: ActivityType;
    attribute: StatAttribute;
    other: StatAttribute;
    category: CategoryID;
    mode: GroupPeriod;
    period: number;
    groups: Group[];
    groupID: number | null;
}

export function groupActivityCharts({
    records, data, type, attribute, other, category, mode, period, groups, groupID,
}: ActivityInput) {
    // Las gráficas en el tiempo reutilizan las de la página de un usuario.
    const dataset = activityDataset(data, type);
    const index = dataset.measures.findIndex((item) => item.id === attribute.id);
    const measure = dataset.measures[index];
    const unit = measure.unit ? ` ${measure.unit}` : "";
    const slot = mode === "week" || mode === "month" ? "día" : "mes";

    const line = linePlot(
        // El total en el tiempo usa todas las actividades, no solo la última de cada quien.
        timeSeries(activityDataset(records, type).entries, index, measure.additive, mode, period),
        `Lineal · ${measureLabel(measure)}: ${measure.additive ? "total del grupo" : "promedio"} por ${slot}`,
        measureLabel(measure), slot === "día" ? "Día" : "Mes", (value) => `${measure.format(value)}${unit}`,
    );
    const bars = groupMeanBars(data, groups, groupID, (members) => activityValues(members, attribute),
        attribute.decimals);
    const histogram = activityHistogram(data, attribute);
    const correlation = activityScatter(data, other, attribute, false);
    const regression = regressionPlot({
        dataset, entries: dataset.entries, mode: mode === "all" ? "each" : mode, period,
        attribute: index, other: index, noun: "Actividad",
    });
    const info = CATEGORIES[category];
    const slices: DonutDatum[] = info.values.map((value, position) => ({
        key: value,
        label: value,
        count: data.filter((record) => info.read(record) === value).length,
        // El último valor es "Sin dato", en gris.
        tone: position === 0 ? "1" : position === 1 ? "2" : "none",
    }));
    const normal = normalityPlot(activityValues(data, attribute), attributeLabel(attribute));

    return { line, bars, histogram, correlation, regression, slices, normal };
}

interface AnthroInput {
    // Registros del periodo y los que se calculan (todos o el último de cada quien).
    records: Anthropometric[];
    data: Anthropometric[];
    onlyLatest: boolean;
    attributeID: FieldID;
    other: AttributeID;
    mode: GroupPeriod;
    period: number;
    groups: Group[];
    groupID: number | null;
}

export function groupAnthroCharts({
    records, data, onlyLatest, attributeID, other, mode, period, groups, groupID,
}: AnthroInput) {
    const info = attributeInfo(attributeID);
    // anthroDataset guarda las medidas en el orden de FIELDS.
    const index = FIELDS.findIndex((field) => field.id === attributeID);
    const dataset = anthroDataset(data, null);
    const slot = mode === "week" || mode === "month" ? "día" : "mes";
    const unit = info.unit ? ` ${info.unit}` : "";

    const monthly = mode === "all" ? monthlyPlot(records, attributeID, onlyLatest) : null;
    const line = mode === "all"
        ? monthly && { ...monthly, title: `Lineal · ${columnLabel(info)}: promedio por mes` }
        : linePlot(
            timeSeries(anthroDataset(records, null).entries, index, false, mode, period),
            `Lineal · ${columnLabel(info)}: promedio por ${slot}`, columnLabel(info), slot === "día" ? "Día" : "Mes",
            (value) => `${value.toFixed(info.decimals)}${unit}`,
        );
    const bars = groupMeanBars(data, groups, groupID, (members) => anthroValues(members, attributeID), info.decimals);
    const histogram = anthroHistogram(data, attributeID, onlyLatest);
    const correlation = anthroScatter(data, other, attributeID, false);
    const regression = regressionPlot({
        dataset, entries: dataset.entries, mode: mode === "all" ? "each" : mode, period,
        attribute: index, other: index, noun: "Registro",
    });
    const slices = hasRange(attributeID) ? rangeSlices(data, attributeID) : [];
    const normal = normalityPlot(anthroValues(data, attributeID), columnLabel(info));

    return { line, bars, histogram, correlation, regression, slices, normal };
}
