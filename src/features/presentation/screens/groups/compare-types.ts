// UC-502: un grupo de la comparación y lo que se escribe de sus cifras.
import { statAttributes, type StatAttribute } from "../../../../core/application/usecases/activities/activityStatistics";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { GroupMember } from "../../../../core/models/group-membership";
import type { SeriesTone } from "../../shared/components/stat-chart";

export interface ComparedGroup {
    id: number;
    name: string;
    // Dónde está: superiores en el organigrama o "Grupo de actividad".
    path: string;
    // Color fijo en tablas y gráficas.
    tone: SeriesTone;
    // Grupo de actividad: la única que cuenta. Grupo ULV: null.
    activityType: ActivityType | null;
    // Integrantes que cumplen los filtros.
    members: GroupMember[];
}

export const TONES: SeriesTone[] = ["1", "2", "3"];

export type GroupKind = "ulv" | "activity";

// Lo elegido para comparar; se conserva al salir y volver.
export interface Comparison {
    kind: GroupKind;
    // Identificadores elegidos de cada clase, en el orden en que se eligieron.
    ulv: number[];
    activity: number[];
    // Grupo base; si no está entre los elegidos, es el primero.
    base: number | null;
    // false = eligiendo; true = viendo la comparación.
    shown: boolean;
}

export const EMPTY_COMPARISON: Comparison = { kind: "ulv", ulv: [], activity: [], base: null, shown: false };

export const countLabel = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`;

// Entre grupos de actividad solo se compara lo que miden las tres.
const SHARED_IDS = new Set(["durationMs", "distance", "caloriesBurned", "age"]);

// Los atributos de actividad que se comparan; `type` null = grupos de actividad.
export function comparableAttributes(type: ActivityType | null): StatAttribute[] {
    return type ? statAttributes(type) : statAttributes("running").filter((item) => SHARED_IDS.has(item.id));
}

export const number = (value: number, digits = 0) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// "+355", "−1,596" o "0". `format` escribe la cantidad sin signo.
export function signed(value: number, format: (value: number) => string): string {
    const text = format(Math.abs(value));
    if (text === format(0)) return text;
    return `${value < 0 ? "−" : "+"}${text}`;
}

// "▲ 9.5 %", "▼ 42.6 %"; "—" si la base es cero.
export function percentText(percent: number | null): string {
    if (percent == null) return "—";
    const text = number(Math.abs(percent), 1);
    if (text === number(0, 1)) return `${text} %`;
    return `${percent < 0 ? "▼" : "▲"} ${text} %`;
}
