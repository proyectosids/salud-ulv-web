// UC-501: periodo elegido (semana de lunes a domingo, mes, año o todo) y series
// en el tiempo de los datos de un grupo. Reutiliza userPeriods.
import type { ActivityRecord } from "../../../models/activity-record";
import type { Anthropometric } from "../../../models/anthropometric";
import { measureValues, slotValues, type Entry } from "../users/personData";
import { dayNumber, MONTH_NAMES, periodKey, type PeriodMode } from "../users/userPeriods";

export type GroupPeriod = PeriodMode | "all";

// El día de una actividad es el del teléfono: se lee del texto de la fecha.
export const activityDay = (record: ActivityRecord) => dayNumber(
    Number(record.registeredAt.slice(0, 4)), Number(record.registeredAt.slice(5, 7)) - 1,
    Number(record.registeredAt.slice(8, 10)),
);

// El de un registro antropométrico, el día local (como en la página de un usuario).
export const anthroDay = (record: Anthropometric) => {
    const date = new Date(record.registeredAt);
    return dayNumber(date.getFullYear(), date.getMonth(), date.getDate());
};

export function inPeriod<T>(records: T[], dayOf: (record: T) => number, mode: GroupPeriod, key: number): T[] {
    return mode === "all" ? records : records.filter((record) => periodKey(dayOf(record), mode) === key);
}

export const shortMonth = (key: number) =>
    `${MONTH_NAMES[key % 12].slice(0, 3)} ${String(Math.floor(key / 12)).slice(2)}`;

export interface SeriesPoint {
    label: string;
    // null = sin datos en ese tramo.
    value: number | null;
}

// Total o promedio de un atributo en cada tramo: días en semana y mes, meses en
// año y, en "todo", cada mes desde el primero con datos.
export function timeSeries(
    entries: Entry[], index: number, additive: boolean, mode: GroupPeriod, key: number,
): SeriesPoint[] {
    if (mode !== "all") return slotValues(entries, index, additive, mode, key);
    if (entries.length === 0) return [];

    const months = new Map<number, Entry[]>();
    entries.forEach((entry) => {
        const month = periodKey(entry.day, "month");
        const list = months.get(month);
        if (list) list.push(entry);
        else months.set(month, [entry]);
    });
    const keys = [...months.keys()];
    const first = Math.min(...keys);

    return Array.from({ length: Math.max(...keys) - first + 1 }, (_, offset) => {
        const values = measureValues(months.get(first + offset) ?? [], index);
        const total = values.reduce((sum, value) => sum + value, 0);
        return {
            label: shortMonth(first + offset),
            value: values.length === 0 ? null : additive ? total : total / values.length,
        };
    });
}
