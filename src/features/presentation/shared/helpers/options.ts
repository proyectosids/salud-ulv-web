// Opciones de los selectores que se repiten en varias pantallas. Antes cada
// pantalla tenía su copia.
import { ACTIVITY_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import type { GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { ACTIVITY_TYPES } from "../../../../core/models/activity-record";

// Arma las opciones de un selector con una primera opción para "todos".
export const allOptions = (all: string, values: string[]) =>
    [{ value: "", label: all }, ...values.map((value) => ({ value, label: value }))];

export const MEMBER_TYPE_OPTIONS = allOptions("Todos", ["Estudiante", "Empleado", "Sin dato"]);

export const GENDER_OPTIONS = allOptions("Todos", ["Femenino", "Masculino", "Sin dato"]);

// Solo la caminata distingue registro manual y automático.
export const RECORDING_MODE_OPTIONS = [
    { value: "", label: "Todos" }, { value: "manual", label: "Manual" }, { value: "automatic", label: "Automático" },
];

export const ACTIVITY_TYPE_OPTIONS = ACTIVITY_TYPES.map((value) => ({ value, label: ACTIVITY_LABELS[value] }));

// Grupos: periodo y sección que se consultan.
export const PERIOD_OPTIONS: { value: GroupPeriod; label: string }[] = [
    { value: "week", label: "Semana" },
    { value: "month", label: "Mes" },
    { value: "year", label: "Año" },
    { value: "all", label: "Todo" },
];

export const GROUP_SECTION_OPTIONS: { value: "progress" | "activity" | "anthro"; label: string }[] = [
    { value: "progress", label: "Progreso" },
    { value: "activity", label: "Actividad física" },
    { value: "anthro", label: "Antropometría" },
];

// Con qué datos se calcula: lo último de cada persona o todo.
export const SCOPE_LABELS = {
    records: { latest: "El último de cada persona", all: "Todos los registros" },
    activities: { latest: "La última de cada persona", all: "Todas las actividades" },
};

// Recuadros con la media de lo principal de cada tipo de actividad.
export const ACTIVITY_TILES = {
    walk: ["durationMs", "distance", "caloriesBurned", "avgPace", "steps", "heartRate"],
    running: ["durationMs", "distance", "caloriesBurned", "avgPace", "avgSpeed", "heartRate"],
    cycling: ["durationMs", "distance", "caloriesBurned", "avgSpeed", "avgElevationGain", "heartRate"],
};
