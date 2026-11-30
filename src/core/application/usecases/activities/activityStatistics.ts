// UC-202 (ejercicios): atributos numéricos y cálculos propios de las actividades.
// Histograma, correlación, normalidad y tendencia se reutilizan de
// anthroStatistics; media, mediana y regresión, de userStatistics.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { MonthValue } from "../anthropometrics/anthroStatistics";
import { genderLabel, memberTypeLabel, NO_DATA } from "../users/userLabels";
import { numericStatistics } from "../users/userStatistics";
import { activityColumns, formatPace, RECORDING_MODE_LABELS, type ActivityColumnID } from "./activityColumns";

export interface StatAttribute {
    id: ActivityColumnID;
    label: string;
    // "" = sin unidad.
    unit: string;
    decimals: number;
    // En la unidad mostrada; null = sin dato, y entonces no se cuenta.
    value: (record: ActivityRecord) => number | null;
}

// Unidad y decimales de cada atributo numérico.
const UNITS: Partial<Record<ActivityColumnID, [unit: string, decimals: number]>> = {
    durationMs: ["min", 1],
    distance: ["km", 2],
    caloriesBurned: ["kcal", 0],
    avgPace: ["min/km", 2],
    elevationGain: ["m", 0],
    avgCadence: ["pasos/min", 0],
    heartRate: ["lpm", 0],
    steps: ["", 0],
    avgSteps: ["pasos/min", 0],
    speed: ["km/h", 1],
    avgSpeed: ["km/h", 1],
    avgElevationGain: ["m/km", 1],
    age: ["años", 0],
};

// Los atributos de un tipo, en el orden de la tabla y con la edad al final.
export function statAttributes(type: ActivityType): StatAttribute[] {
    const attributes = activityColumns(type).flatMap((column): StatAttribute[] => {
        const info = UNITS[column.id];
        if (!info) return [];
        const value = (record: ActivityRecord) => {
            const result = column.value(record);
            if (typeof result !== "number") return null;
            // La duración se guarda en milisegundos y se analiza en minutos.
            return column.id === "durationMs" ? result / 60_000 : result;
        };
        return [{ id: column.id, label: column.label, unit: info[0], decimals: info[1], value }];
    });
    return [...attributes.filter((item) => item.id !== "age"), ...attributes.filter((item) => item.id === "age")];
}

export const attributeLabel = (attribute: StatAttribute) =>
    attribute.unit ? `${attribute.label} (${attribute.unit})` : attribute.label;

// Una cifra del atributo; el ritmo se escribe como minutos y segundos.
export function formatStat(attribute: StatAttribute, value: number | null, decimals = attribute.decimals): string {
    if (value == null) return "—";
    if (attribute.id === "avgPace") return formatPace(value);
    return value.toFixed(decimals);
}

export const valuesOf = (records: ActivityRecord[], attribute: StatAttribute) =>
    records.flatMap((record) => {
        const value = attribute.value(record);
        return value == null ? [] : [value];
    });

// Pares (x, y) de las actividades que tienen ambos datos.
export function pairs(records: ActivityRecord[], x: StatAttribute, y: StatAttribute) {
    return records.flatMap((record) => {
        const a = x.value(record);
        const b = y.value(record);
        return a == null || b == null ? [] : [{ x: a, y: b, record }];
    });
}

export const countPeople = (records: ActivityRecord[]) => new Set(records.map((record) => record.userCode)).size;

// La actividad más reciente de cada persona.
export function latestPerPerson(records: ActivityRecord[]): ActivityRecord[] {
    const latest = new Map<string, ActivityRecord>();
    records.forEach((record) => {
        const current = latest.get(record.userCode);
        if (!current || Date.parse(record.registeredAt) > Date.parse(current.registeredAt)) {
            latest.set(record.userCode, record);
        }
    });
    return [...latest.values()];
}

// Meses desde el año 0, según la fecha local del teléfono ("2026-11-...").
const monthKey = (record: ActivityRecord) =>
    Number(record.registeredAt.slice(0, 4)) * 12 + Number(record.registeredAt.slice(5, 7)) - 1;

const monthLabel = (key: number) =>
    new Date(Math.floor(key / 12), key % 12, 1).toLocaleDateString("es-MX", { month: "short", year: "2-digit" });

// Promedio de cada mes: con todas las actividades, o con la última de cada
// persona en ese mes. Los meses sin datos conservan su lugar en el eje.
export function monthlyMeans(records: ActivityRecord[], attribute: StatAttribute, onlyLatest = false): MonthValue[] {
    const months = new Map<number, ActivityRecord[]>();
    records.forEach((record) => {
        const key = monthKey(record);
        const month = months.get(key);
        if (month) month.push(record);
        else months.set(key, [record]);
    });
    const keys = [...months.keys()].sort((a, b) => a - b);

    return keys.flatMap((key) => {
        const month = months.get(key)!;
        const values = valuesOf(onlyLatest ? latestPerPerson(month) : month, attribute);
        const { mean } = numericStatistics(values);
        return mean == null ? [] : [{ x: key - keys[0], label: monthLabel(key), value: mean, count: values.length }];
    });
}

// Evolución de una persona, de la actividad más antigua a la más nueva.
export function history(records: ActivityRecord[], attribute: StatAttribute) {
    return [...records]
        .sort((a, b) => Date.parse(a.registeredAt) - Date.parse(b.registeredAt))
        .flatMap((record) => {
            const value = attribute.value(record);
            return value == null ? [] : [{ record, value }];
        });
}

// Por qué se puede repartir la dona.
export type CategoryID = "gender" | "memberType" | "recordingMode";

export const CATEGORIES: Record<CategoryID, { label: string; values: string[]; read: (r: ActivityRecord) => string }> = {
    gender: { label: "Género", values: ["Femenino", "Masculino", NO_DATA], read: genderLabel },
    memberType: { label: "Tipo de miembro", values: ["Estudiante", "Empleado", NO_DATA], read: memberTypeLabel },
    recordingMode: {
        label: "Modo de registro", values: ["Manual", "Automático", NO_DATA],
        read: (record) => RECORDING_MODE_LABELS[record.recordingMode ?? ""] ?? NO_DATA,
    },
};
