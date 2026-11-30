// Columnas de las actividades: nombre, unidad y valor de cada dato. Las usan el
// listado, el orden y la exportación para que muestren lo mismo.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import { fullName, genderLabel, memberTypeLabel, NO_DATA } from "../users/userLabels";

// Nombre de cada tipo de actividad.
export const ACTIVITY_LABELS: Record<ActivityType, string> =
    { walk: "Caminata", running: "Running", cycling: "Ciclismo" };

export const RECORDING_MODE_LABELS: Record<string, string> = { manual: "Manual", automatic: "Automático" };

export type ActivityColumnID =
    | "userCode" | "name" | "gender" | "age" | "memberType" | "groupName" | "registeredAt" | "durationMs"
    | "distance" | "caloriesBurned" | "avgPace" | "elevationGain" | "avgCadence" | "heartRate" | "steps"
    | "avgSteps" | "recordingMode" | "speed" | "avgSpeed" | "avgElevationGain";

type Cell = string | number | null;

export interface ActivityColumn {
    id: ActivityColumnID;
    label: string;
    // Dato en la unidad que se muestra; null = sin dato. Sirve para ordenar y calcular.
    value: (record: ActivityRecord) => Cell;
    // Texto de la web, con su unidad.
    web: (record: ActivityRecord) => Cell;
    // Como está guardado en la base de datos.
    database: (record: ActivityRecord) => Cell;
}

const two = (value: number) => String(value).padStart(2, "0");

const decimal = (value: number, digits: number) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// "32:10" o "1:02:30".
export function formatDuration(milliseconds: number): string {
    const total = Math.round(milliseconds / 1000);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = two(total % 60);
    return hours > 0 ? `${hours}:${two(minutes)}:${seconds}` : `${minutes}:${seconds}`;
}

// Ritmo en min/km como "5:37".
export function formatPace(minutes: number): string {
    const total = Math.round(minutes * 60);
    return `${Math.floor(total / 60)}:${two(total % 60)}`;
}

// "27/11/2026 14:06". Se lee del texto para conservar la hora local del teléfono.
export function formatActivityDate(value: string): string {
    return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} ${value.slice(11, 16)}`;
}

// Columna numérica: sin dato se muestra como tal, nunca como cero.
function numeric(
    id: ActivityColumnID,
    label: string,
    value: (record: ActivityRecord) => number | null,
    text: (value: number) => string,
    database: (record: ActivityRecord) => Cell,
): ActivityColumn {
    return {
        id, label, value, database,
        web: (record) => {
            const result = value(record);
            return result == null ? NO_DATA : text(result);
        },
    };
}

// Datos de la persona y de la actividad que tienen los tres tipos.
const person: ActivityColumn[] = [
    { id: "userCode", label: "Matrícula", value: (r) => r.userCode, web: (r) => r.userCode, database: (r) => r.userCode },
    {
        id: "name", label: "Nombre completo", value: (r) => fullName(r) || null,
        web: (r) => fullName(r) || NO_DATA, database: (r) => fullName(r) || null,
    },
    { id: "gender", label: "Género", value: (r) => r.gender, web: genderLabel, database: (r) => r.gender },
    numeric("age", "Edad", (r) => r.age, (v) => String(v), (r) => r.age),
    {
        id: "memberType", label: "Tipo de miembro", value: (r) => (r.memberType == null ? null : memberTypeLabel(r)),
        web: memberTypeLabel, database: (r) => r.memberType,
    },
    {
        id: "groupName", label: "Grupo ULV", value: (r) => r.groupName,
        web: (r) => r.groupName ?? "Sin grupo", database: (r) => r.groupName,
    },
    {
        id: "registeredAt", label: "Fecha de la actividad", value: (r) => Date.parse(r.registeredAt),
        web: (r) => formatActivityDate(r.registeredAt), database: (r) => r.registeredAt,
    },
];

// La app aún no capta la frecuencia cardiaca y en ciclismo manda cadencia 0:
// ambas se muestran como "Sin dato".
const measures = (type: ActivityType): ActivityColumn[] => [
    numeric("durationMs", "Duración", (r) => r.durationMs, formatDuration, (r) => r.durationMs),
    numeric("distance", "Distancia", (r) => r.distance / 1000, (v) => `${decimal(v, 2)} km`, (r) => r.distance),
    numeric("caloriesBurned", "Calorías", (r) => r.caloriesBurned, (v) => `${decimal(v, 0)} kcal`,
        (r) => r.caloriesBurned),
    numeric("avgPace", "Ritmo promedio", (r) => (r.avgPace > 0 ? r.avgPace : null), (v) => `${formatPace(v)} /km`,
        (r) => r.avgPace),
    numeric("elevationGain", "Elevación", (r) => r.elevationGain, (v) => `${decimal(v, 0)} m`, (r) => r.elevationGain),
    numeric("avgCadence", "Cadencia promedio",
        (r) => (type === "cycling" && r.avgCadence <= 0 ? null : r.avgCadence),
        (v) => `${decimal(v, 0)} pasos/min`, (r) => r.avgCadence),
    numeric("heartRate", "Frecuencia cardiaca",
        (r) => (r.heartRate != null && r.heartRate > 0 ? r.heartRate : null),
        (v) => `${decimal(v, 0)} lpm`, (r) => r.heartRate),
];

// Velocidades guardadas en m/s; se muestran en km/h.
const speeds: ActivityColumn[] = [
    numeric("speed", "Velocidad máxima", (r) => (r.speed == null ? null : r.speed * 3.6),
        (v) => `${decimal(v, 1)} km/h`, (r) => r.speed ?? null),
    numeric("avgSpeed", "Velocidad promedio", (r) => (r.avgSpeed == null ? null : r.avgSpeed * 3.6),
        (v) => `${decimal(v, 1)} km/h`, (r) => r.avgSpeed ?? null),
];

// Datos propios de cada tipo.
const specific: Record<ActivityType, ActivityColumn[]> = {
    walk: [
        numeric("steps", "Pasos", (r) => r.steps ?? null, (v) => decimal(v, 0), (r) => r.steps ?? null),
        numeric("avgSteps", "Promedio de pasos", (r) => r.avgSteps ?? null, (v) => `${decimal(v, 0)} pasos/min`,
            (r) => r.avgSteps ?? null),
        {
            id: "recordingMode", label: "Modo de registro", value: (r) => r.recordingMode ?? null,
            web: (r) => RECORDING_MODE_LABELS[r.recordingMode ?? ""] ?? NO_DATA,
            database: (r) => r.recordingMode ?? null,
        },
    ],
    running: speeds,
    cycling: [
        ...speeds,
        numeric("avgElevationGain", "Ascenso promedio por km", (r) => r.avgElevationGain ?? null,
            (v) => `${decimal(v, 1)} m/km`, (r) => r.avgElevationGain ?? null),
    ],
};

// Todas las columnas de un tipo, en el orden en que se muestran.
export function activityColumns(type: ActivityType): ActivityColumn[] {
    return [...person, ...measures(type), ...specific[type]];
}
