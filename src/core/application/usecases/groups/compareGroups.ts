// UC-502: qué grupos se pueden comparar y cómo se calculan la diferencia y el
// porcentaje de cambio contra el grupo base.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { Group } from "../../../models/group";
import type { GroupMembership } from "../../../models/group-membership";
import { groupWithDescendants, subgroups, topLevel } from "../users/groupSummary";
import { effortOf, measureUnit } from "./groupProgress";

export const MIN_GROUPS = 2;
export const MAX_GROUPS = 3;

// ---------- Elección de grupos ----------

export interface OrgRow {
    group: Group;
    // 0 = vicerrectoría o dirección.
    depth: number;
    // El grupo y todo lo que cuelga de él.
    ids: Set<number>;
    members: number;
}

// El organigrama en orden de árbol, sin la Rectoría (es toda la universidad).
export function orgRows(groups: Group[], memberships: GroupMembership[]): OrgRow[] {
    const direct = new Map<number, number>();
    memberships.forEach(({ groupID }) => {
        if (groupID != null) direct.set(groupID, (direct.get(groupID) ?? 0) + 1);
    });

    const rows: OrgRow[] = [];
    const add = (group: Group, depth: number) => {
        const ids = groupWithDescendants(groups, group.groupID);
        const members = [...ids].reduce((sum, id) => sum + (direct.get(id) ?? 0), 0);
        rows.push({ group, depth, ids, members });
        subgroups(groups, group.groupID).forEach((child) => add(child, depth + 1));
    };
    topLevel(groups).forEach((group) => add(group, 0));
    return rows;
}

// Por qué no se puede agregar un grupo a la comparación (null = sí se puede).
// Un grupo y otro que está dentro de él no se comparan: las mismas personas
// contarían en los dos.
export function blockedReason(row: OrgRow, rows: OrgRow[], chosen: number[]): string | null {
    const id = row.group.groupID;
    if (chosen.includes(id)) return null;
    if (row.members === 0) return "Sin integrantes";
    if (chosen.some((other) => row.ids.has(other))) return "Incluye un grupo ya elegido";
    if (rows.some((item) => chosen.includes(item.group.groupID) && item.ids.has(id))) {
        return "Está dentro de un grupo ya elegido";
    }
    return chosen.length >= MAX_GROUPS ? `Ya elegiste ${MAX_GROUPS} grupos` : null;
}

// ---------- Diferencia y porcentaje de cambio ----------

export interface Change {
    difference: number;
    // null = la base es cero y no hay contra qué calcular.
    percent: number | null;
}

export function changeFrom(base: number | null, value: number | null): Change | null {
    if (base == null || value == null) return null;
    const difference = value - base;
    return { difference, percent: base === 0 ? null : (difference * 100) / Math.abs(base) };
}

// ---------- Progreso ----------

// Promedio por integrante o suma del grupo.
export type Measure = "average" | "total";

export interface GroupTotals {
    members: number;
    // Integrantes con al menos una actividad.
    active: number;
    // Pasos o kilómetros, según la actividad (lo que define el aporte).
    contribution: number;
    distanceKm: number;
    minutes: number;
    calories: number;
    activities: number;
}

// `records` trae solo lo que cuenta para el grupo en el periodo.
export function groupTotals(records: ActivityRecord[], members: number, type: ActivityType): GroupTotals {
    const effort = effortOf(records, type);
    return {
        members,
        active: new Set(records.map((record) => record.userCode)).size,
        contribution: effort.total,
        distanceKm: effort.distanceKm,
        minutes: effort.durationMs / 60_000,
        calories: effort.calories,
        activities: effort.activities,
    };
}

export type ProgressMetricID = "steps" | "distance" | "time" | "calories" | "activities" | "active";

export interface ProgressMetric {
    id: ProgressMetricID;
    label: string;
    // Decimales del total y del promedio por integrante.
    decimals: [total: number, average: number];
    total: (totals: GroupTotals) => number;
}

const NOUNS: Record<ActivityType, string> = { walk: "Caminatas", running: "Carreras", cycling: "Recorridos" };

// `type` null = grupos de actividad: cada uno cuenta la suya y no hay pasos.
export function progressMetrics(type: ActivityType | null): ProgressMetric[] {
    const metrics: ProgressMetric[] = [
        { id: "steps", label: "Pasos", decimals: [0, 0], total: (item) => item.contribution },
        { id: "distance", label: "Distancia (km)", decimals: [1, 2], total: (item) => item.distanceKm },
        { id: "time", label: "Tiempo (min)", decimals: [0, 1], total: (item) => item.minutes },
        { id: "calories", label: "Calorías (kcal)", decimals: [0, 0], total: (item) => item.calories },
        {
            id: "activities", label: type == null ? "Actividades" : NOUNS[type], decimals: [0, 2],
            total: (item) => item.activities,
        },
        // En promedio es el porcentaje de integrantes; en total, cuántos son.
        { id: "active", label: "Con actividad", decimals: [0, 1], total: (item) => item.active },
    ];
    return type != null && measureUnit(type) === "pasos" ? metrics : metrics.filter((item) => item.id !== "steps");
}

// null = el grupo no tiene actividad en el periodo.
export function metricValue(metric: ProgressMetric, totals: GroupTotals, measure: Measure): number | null {
    if (totals.activities === 0) return null;
    const total = metric.total(totals);
    if (measure === "total") return total;
    return metric.id === "active" ? (total * 100) / totals.members : total / totals.members;
}
