// Qué se puede cruzar en la prueba de chi cuadrada en cada sección: categorías,
// rangos de referencia y cifras partidas en tres niveles.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { Anthropometric } from "../../../models/anthropometric";
import type { Group } from "../../../models/group";
import type { UserRecord } from "../../../models/user-record";
import { RECORDING_MODE_LABELS } from "../activities/activityColumns";
import { formatStat, statAttributes } from "../activities/activityStatistics";
import { ATTRIBUTES, readValue } from "../anthropometrics/anthroFields";
import { classify, hasRange } from "../anthropometrics/anthroRanges";
import { groupBuckets } from "../users/groupSummary";
import type { Dataset, Entry } from "../users/personData";
import { genderLabel, memberTypeLabel, NO_DATA } from "../users/userLabels";
import type { CategoryVariable } from "./chiSquare";

const CATEGORIES = "Categorías";
const RANGES = "Rango de referencia";
const LEVELS = "Cifras en tres niveles";

// "Sin dato" no es una categoría: no se cuenta.
const known = (label: string) => (label === NO_DATA ? null : label);

function category<T>(
    id: string, label: string, categories: string[], read: (record: T) => string | null,
): CategoryVariable<T> {
    return { id, label, option: label, group: CATEGORIES, prepare: () => ({ categories, read }) };
}

// Bajo, Normal o Alto según el rango de referencia.
function rangeVariable<T>(id: string, label: string, read: (record: T) => string | null): CategoryVariable<T> {
    return {
        id: `range-${id}`,
        label,
        option: `${label}: Bajo, Normal, Alto`,
        group: RANGES,
        prepare: () => ({ categories: ["Bajo", "Normal", "Alto"], read }),
    };
}

// Cifras en tres niveles de tamaño parecido (terciles de los datos filtrados).
function levelVariable<T>(
    id: string, label: string, value: (record: T) => number | null, format: (value: number) => string, unit: string,
): CategoryVariable<T> {
    const suffix = unit === "" ? "" : ` ${unit}`;
    return {
        id: `level-${id}`,
        label,
        option: `${label}: en tres niveles`,
        group: LEVELS,
        prepare: (records) => {
            const sorted = records.flatMap((record) => {
                const result = value(record);
                return result == null ? [] : [result];
            }).sort((a, b) => a - b);
            if (sorted.length === 0) return { categories: [], read: () => null };

            const cut = (third: number) => sorted[Math.ceil((sorted.length * third) / 3) - 1];
            const low = cut(1);
            const high = cut(2);
            const names = [
                `Bajo (hasta ${format(low)}${suffix})`,
                `Medio (${format(low)} a ${format(high)}${suffix})`,
                `Alto (más de ${format(high)}${suffix})`,
            ];
            return {
                categories: names,
                read: (record) => {
                    const result = value(record);
                    if (result == null) return null;
                    return result <= low ? names[0] : result <= high ? names[1] : names[2];
                },
            };
        },
    };
}

// Datos de la persona. El grupo se reparte como en las gráficas de barras.
function personVariables<T extends UserRecord>(groups: Group[] | null, groupID: number | null): CategoryVariable<T>[] {
    const variables = [
        category<T>("gender", "Género", ["Femenino", "Masculino"], (record) => known(genderLabel(record))),
        category<T>("memberType", "Tipo de miembro", ["Estudiante", "Empleado"],
            (record) => known(memberTypeLabel(record))),
    ];
    if (groups == null) return variables;

    return [...variables, {
        id: "group",
        label: "Grupo ULV",
        option: "Grupo ULV",
        group: CATEGORIES,
        prepare: (records) => {
            const buckets = groupBuckets(records, groups, groupID);
            const names = new Map<T, string>();
            buckets.forEach((bucket) => bucket.members.forEach((member) => names.set(member, bucket.label)));
            return { categories: buckets.map((bucket) => bucket.label), read: (record) => names.get(record) ?? null };
        },
    }];
}

export function anthroVariables(groups: Group[] | null, groupID: number | null): CategoryVariable<Anthropometric>[] {
    return [
        ...personVariables<Anthropometric>(groups, groupID),
        ...ATTRIBUTES.filter((info) => hasRange(info.id)).map((info) =>
            rangeVariable<Anthropometric>(info.id, info.label,
                (record) => classify(readValue(record, info.id), info.id, record.gender))),
        ...ATTRIBUTES.map((info) =>
            levelVariable<Anthropometric>(info.id, info.label, (record) => readValue(record, info.id),
                (value) => value.toFixed(info.decimals), info.unit)),
    ];
}

export function activityVariables(
    type: ActivityType, groups: Group[] | null, groupID: number | null,
): CategoryVariable<ActivityRecord>[] {
    return [
        ...personVariables<ActivityRecord>(groups, groupID),
        // El modo de registro solo existe en caminata.
        ...(type === "walk"
            ? [category<ActivityRecord>("recordingMode", "Modo de registro",
                Object.values(RECORDING_MODE_LABELS),
                (record) => RECORDING_MODE_LABELS[record.recordingMode ?? ""] ?? null)]
            : []),
        ...statAttributes(type).map((attribute) =>
            levelVariable<ActivityRecord>(attribute.id, attribute.label, attribute.value,
                (value) => formatStat(attribute, value), attribute.unit)),
    ];
}

// UC-202: una sola persona, así que solo se cruzan datos de sus registros.
export function entryVariables(dataset: Dataset): CategoryVariable<Entry>[] {
    const variables: CategoryVariable<Entry>[] = [];
    if (dataset.columns.some((column) => column.id === "recordingMode")) {
        variables.push(category<Entry>("recordingMode", "Modo de registro", Object.values(RECORDING_MODE_LABELS),
            (entry) => known(entry.cells.recordingMode.text)));
    }
    // El rango depende del género de la persona (solo antropometría).
    dataset.measures.forEach((measure, index) => {
        const { range } = measure;
        if (!range) return;
        variables.push(rangeVariable<Entry>(measure.id, measure.label, (entry) => {
            const value = entry.values[index];
            if (value == null) return null;
            return value < range.min ? "Bajo" : value > range.max ? "Alto" : "Normal";
        }));
    });
    dataset.measures.forEach((measure, index) => {
        variables.push(levelVariable<Entry>(measure.id, measure.label, (entry) => entry.values[index],
            (value) => measure.format(value), measure.unit));
    });
    return variables;
}
