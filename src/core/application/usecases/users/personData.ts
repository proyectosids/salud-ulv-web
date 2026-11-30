// UC-202: actividades y antropometría de una persona con la misma forma, para que
// las gráficas, estadísticas y listados sirvan a las dos.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { Anthropometric } from "../../../models/anthropometric";
import { activityColumns, type ActivityColumnID } from "../activities/activityColumns";
import { formatStat, statAttributes } from "../activities/activityStatistics";
import { FIELDS, readValue } from "../anthropometrics/anthroFields";
import { rangeFor } from "../anthropometrics/anthroRanges";
import type { MonthValue } from "../anthropometrics/anthroStatistics";
import { dayNumber, MONTH_NAMES, periodSlots, shortDay, periodKey, type PeriodMode, type ViewMode } from "./userPeriods";
import { numericStatistics } from "./userStatistics";

// Un atributo numérico que se puede graficar.
export interface Measure {
    id: string;
    label: string;
    // "" = sin unidad.
    unit: string;
    decimals: number;
    // true: en un periodo se suma (distancia); false: se promedia (ritmo).
    additive: boolean;
    // Rango normal (solo antropometría).
    range: { min: number; max: number } | null;
    format: (value: number | null, decimals?: number) => string;
}

export interface ListColumn {
    id: string;
    label: string;
}

// Una actividad o un registro antropométrico.
export interface Entry {
    // Día del calendario (ver userPeriods).
    day: number;
    // Instante, para ordenar.
    time: number;
    // En el orden de `measures`; null = sin dato.
    values: (number | null)[];
    // Texto y valor para ordenar de cada columna del listado.
    cells: Record<string, { text: string; sort: string | number | null }>;
}

export interface Dataset {
    measures: Measure[];
    columns: ListColumn[];
    // De la más antigua a la más nueva.
    entries: Entry[];
}

export const measureLabel = ({ label, unit }: Measure) =>
    unit === "" || label.startsWith(unit) ? label : `${label} (${unit})`;

// Lo que tiene sentido sumar en un periodo.
const ADDITIVE = new Set(["durationMs", "distance", "caloriesBurned", "elevationGain", "steps"]);

// Datos de la persona: ya están en el encabezado de la página.
const PERSON_COLUMNS = new Set<ActivityColumnID>(["userCode", "name", "gender", "age", "memberType", "groupName"]);

const oldestFirst = (entries: Entry[]) => entries.sort((a, b) => a.time - b.time);

export function activityDataset(records: ActivityRecord[], type: ActivityType): Dataset {
    // La edad no es una medida de la actividad.
    const attributes = statAttributes(type).filter((attribute) => attribute.id !== "age");
    const columns = activityColumns(type).filter((column) => !PERSON_COLUMNS.has(column.id));

    return {
        measures: attributes.map((attribute) => ({
            id: attribute.id,
            label: attribute.label,
            unit: attribute.unit,
            decimals: attribute.decimals,
            additive: ADDITIVE.has(attribute.id),
            range: null,
            format: (value, decimals) => formatStat(attribute, value, decimals),
        })),
        columns,
        entries: oldestFirst(records.map((record) => {
            // La fecha se lee del texto para conservar el día local del teléfono.
            const text = record.registeredAt;
            return {
                day: dayNumber(Number(text.slice(0, 4)), Number(text.slice(5, 7)) - 1, Number(text.slice(8, 10))),
                time: Date.parse(text),
                values: attributes.map((attribute) => attribute.value(record)),
                cells: Object.fromEntries(columns.map((column) =>
                    [column.id, { text: String(column.web(record)), sort: column.value(record) }])),
            };
        })),
    };
}

export function anthroDataset(records: Anthropometric[], gender: string | null): Dataset {
    const measures: Measure[] = FIELDS.map((field) => ({
        id: field.id,
        label: field.label,
        unit: field.unit,
        decimals: field.decimals,
        additive: false,
        range: rangeFor(field.id, gender),
        format: (value, decimals = field.decimals) => (value == null ? "—" : value.toFixed(decimals)),
    }));

    return {
        measures,
        columns: [
            { id: "registeredAt", label: "Fecha del registro" },
            ...measures.map((measure) => ({ id: measure.id, label: measureLabel(measure) })),
        ],
        entries: oldestFirst(records.map((record) => {
            const date = new Date(record.registeredAt);
            const day = dayNumber(date.getFullYear(), date.getMonth(), date.getDate());
            const values = FIELDS.map((field) => readValue(record, field.id));
            return {
                day,
                time: date.getTime(),
                values,
                cells: Object.fromEntries([
                    ["registeredAt", {
                        text: date.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }),
                        sort: date.getTime(),
                    }],
                    ...measures.map((measure, index) =>
                        [measure.id, { text: measure.format(values[index]), sort: values[index] }]),
                ]),
            };
        })),
    };
}

// Los valores que existen de un atributo.
export const measureValues = (entries: Entry[], index: number) =>
    entries.flatMap((entry) => {
        const value = entry.values[index];
        return value == null ? [] : [value];
    });

// Pares (x, y) de lo que tiene ambos datos.
export const measurePairs = (entries: Entry[], x: number, y: number) =>
    entries.flatMap((entry) => {
        const a = entry.values[x];
        const b = entry.values[y];
        return a == null || b == null ? [] : [{ x: a, y: b, entry }];
    });

export const entriesIn = (entries: Entry[], mode: PeriodMode, key: number) =>
    entries.filter((entry) => periodKey(entry.day, mode) === key);

// Total o promedio de cada día (o mes) del periodo; null donde no hay datos.
export function slotValues(entries: Entry[], index: number, additive: boolean, mode: PeriodMode, key: number) {
    const { labels, slotOf } = periodSlots(key, mode);
    return labels.map((label, slot) => {
        const values = measureValues(entries.filter((entry) => slotOf(entry.day) === slot), index);
        const total = values.reduce((sum, value) => sum + value, 0);
        return { label, value: values.length === 0 ? null : additive ? total : total / values.length };
    });
}

// Promedios para las tendencias: por mes, o por día al ver una semana o un mes.
export function timeMeans(entries: Entry[], index: number, mode: ViewMode): MonthValue[] {
    const daily = mode === "week" || mode === "month";
    const groups = new Map<number, Entry[]>();
    entries.forEach((entry) => {
        const key = daily ? entry.day : periodKey(entry.day, "month");
        const group = groups.get(key);
        if (group) group.push(entry);
        else groups.set(key, [entry]);
    });
    const keys = [...groups.keys()].sort((a, b) => a - b);

    return keys.flatMap((key) => {
        const values = measureValues(groups.get(key)!, index);
        const { mean } = numericStatistics(values);
        const label = daily ? shortDay(key) : `${MONTH_NAMES[key % 12].slice(0, 3)} ${Math.floor(key / 12)}`;
        return mean == null ? [] : [{ x: key - keys[0], label, value: mean, count: values.length }];
    });
}
