// UC-502: actividades y antropometría de los grupos comparados con la misma
// forma, para que una sola tabla y las mismas gráficas sirvan a las dos.
import type { ActivityRecord } from "../../../models/activity-record";
import type { Anthropometric } from "../../../models/anthropometric";
import { formatStat, type StatAttribute } from "../activities/activityStatistics";
import { ATTRIBUTES, readValue } from "../anthropometrics/anthroFields";
import { decimalHistogram, type MonthValue } from "../anthropometrics/anthroStatistics";
import { MONTH_NAMES, periodKey, periodSlots, type PeriodMode } from "../users/userPeriods";
import { numericStatistics, type Bin } from "../users/userStatistics";
import { activityDay, anthroDay, shortMonth, type GroupPeriod } from "./groupPeriods";

// Un atributo numérico que se puede comparar.
export interface Variable {
    id: string;
    label: string;
    // "" = sin unidad.
    unit: string;
    decimals: number;
    // false: solo sirve para comparar en la correlación (edad).
    measured: boolean;
    format: (value: number | null, decimals?: number) => string;
}

// Una actividad o un registro antropométrico.
export interface Observation {
    userCode: string;
    day: number;
    time: number;
    // En el orden de las variables; null = sin dato.
    values: (number | null)[];
}

export const variableLabel = ({ label, unit }: Variable) =>
    unit === "" || label.startsWith(unit) ? label : `${label} (${unit})`;

export const activityVariables = (attributes: StatAttribute[]): Variable[] => attributes.map((attribute) => ({
    id: attribute.id,
    label: attribute.label,
    unit: attribute.unit,
    decimals: attribute.decimals,
    measured: attribute.id !== "age",
    format: (value, decimals) => formatStat(attribute, value, decimals),
}));

export const activityObservations = (records: ActivityRecord[], attributes: StatAttribute[]): Observation[] =>
    records.map((record) => ({
        userCode: record.userCode,
        day: activityDay(record),
        time: Date.parse(record.registeredAt),
        values: attributes.map((attribute) => attribute.value(record)),
    }));

export const ANTHRO_VARIABLES: Variable[] = ATTRIBUTES.map((info) => ({
    id: info.id,
    label: info.label,
    unit: info.unit,
    decimals: info.decimals,
    measured: info.id !== "age",
    format: (value, decimals = info.decimals) => (value == null ? "—" : value.toFixed(decimals)),
}));

export const anthroObservations = (records: Anthropometric[]): Observation[] => records.map((record) => ({
    userCode: record.userCode,
    day: anthroDay(record),
    time: Date.parse(record.registeredAt),
    values: ATTRIBUTES.map((info) => readValue(record, info.id)),
}));

export const valuesAt = (observations: Observation[], index: number) =>
    observations.flatMap((item) => {
        const value = item.values[index];
        return value == null ? [] : [value];
    });

export const pairsAt = (observations: Observation[], x: number, y: number) =>
    observations.flatMap((item) => {
        const a = item.values[x];
        const b = item.values[y];
        return a == null || b == null ? [] : [{ x: a, y: b, item }];
    });

export const countPersons = (observations: Observation[]) => new Set(observations.map((item) => item.userCode)).size;

// Lo más reciente de cada persona.
export function latestOfEach(observations: Observation[]): Observation[] {
    const latest = new Map<string, Observation>();
    observations.forEach((item) => {
        const current = latest.get(item.userCode);
        if (!current || item.time > current.time) latest.set(item.userCode, item);
    });
    return [...latest.values()];
}

function byMonth(observations: Observation[]): Map<number, Observation[]> {
    const months = new Map<number, Observation[]>();
    observations.forEach((item) => {
        const key = periodKey(item.day, "month");
        const list = months.get(key);
        if (list) list.push(item);
        else months.set(key, [item]);
    });
    return months;
}

// Promedio de cada mes, para las tendencias. Con `onlyLatest`, lo último de cada
// persona en ese mes.
export function monthMeans(observations: Observation[], index: number, onlyLatest: boolean): MonthValue[] {
    const months = byMonth(observations);
    const keys = [...months.keys()].sort((a, b) => a - b);

    return keys.flatMap((key) => {
        const month = months.get(key)!;
        const values = valuesAt(onlyLatest ? latestOfEach(month) : month, index);
        const { mean } = numericStatistics(values);
        const label = `${MONTH_NAMES[key % 12].slice(0, 3)} ${Math.floor(key / 12)}`;
        return mean == null ? [] : [{ x: key - keys[0], label, value: mean, count: values.length }];
    });
}

export interface AlignedSeries {
    // "Día" o "Mes".
    slot: string;
    labels: string[];
    // Un renglón por grupo; null = sin datos en ese tramo.
    values: (number | null)[][];
}

// Promedio de cada grupo en los mismos tramos: días en semana y mes, meses en año
// y, en "todo", cada mes desde el primero con datos de cualquiera.
export function alignedMeans(
    sets: Observation[][], index: number, mode: GroupPeriod, key: number,
): AlignedSeries {
    const mean = (items: Observation[]) => numericStatistics(valuesAt(items, index)).mean;

    if (mode !== "all") {
        const { labels, slotOf } = periodSlots(key, mode as PeriodMode);
        return {
            slot: mode === "year" ? "Mes" : "Día",
            labels,
            values: sets.map((set) => labels.map((_, slot) => mean(set.filter((item) => slotOf(item.day) === slot)))),
        };
    }

    const keys = sets.flat().map((item) => periodKey(item.day, "month"));
    if (keys.length === 0) return { slot: "Mes", labels: [], values: sets.map(() => []) };
    const first = Math.min(...keys);
    const length = Math.max(...keys) - first + 1;
    return {
        slot: "Mes",
        labels: Array.from({ length }, (_, offset) => shortMonth(first + offset)),
        values: sets.map((set) => {
            const months = byMonth(set);
            return Array.from({ length }, (_, offset) => mean(months.get(first + offset) ?? []));
        }),
    };
}

export interface SharedHistogram {
    bins: Bin[];
    // Porcentaje de los datos de cada grupo en cada intervalo.
    shares: number[][];
}

// Mismos intervalos para todos; en porcentaje porque los grupos no miden lo mismo.
export function sharedHistogram(sets: number[][]): SharedHistogram | null {
    const all = sets.flat();
    if (all.length < 3) return null;
    const bins = decimalHistogram(all);
    return {
        bins,
        shares: sets.map((values) => bins.map((bin) => (values.length === 0 ? 0
            : (values.filter((value) => value >= bin.from && value < bin.to).length * 100) / values.length))),
    };
}
