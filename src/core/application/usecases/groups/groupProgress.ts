// UC-501: progreso de un grupo y aporte de cada integrante, con las reglas de la
// app (UC-402): caminata en pasos y running y ciclismo en kilómetros, de mayor a
// menor y quienes no tienen registros al final.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { Group } from "../../../models/group";
import type { GroupMember } from "../../../models/group-membership";
import { groupBuckets } from "../users/groupSummary";
import { fullName } from "../users/userLabels";
import { dayNumber, MONTH_NAMES, periodKey } from "../users/userPeriods";
import { activityDay, shortMonth, type GroupPeriod } from "./groupPeriods";

// Cómo se llama y en qué unidad va lo que define el aporte.
export const measureName = (type: ActivityType) => (type === "walk" ? "Pasos" : "Distancia");
export const measureUnit = (type: ActivityType) => (type === "walk" ? "pasos" : "km");

export const contribution = (record: ActivityRecord, type: ActivityType) =>
    type === "walk" ? record.steps ?? 0 : record.distance / 1000;

export interface Effort {
    // Pasos o kilómetros, según la actividad.
    total: number;
    distanceKm: number;
    durationMs: number;
    calories: number;
    activities: number;
}

export function effortOf(records: ActivityRecord[], type: ActivityType): Effort {
    return records.reduce<Effort>((sum, record) => ({
        total: sum.total + contribution(record, type),
        distanceKm: sum.distanceKm + record.distance / 1000,
        durationMs: sum.durationMs + record.durationMs,
        calories: sum.calories + record.caloriesBurned,
        activities: sum.activities + 1,
    }), { total: 0, distanceKm: 0, durationMs: 0, calories: 0, activities: 0 });
}

export interface MemberProgress extends Effort {
    member: GroupMember;
    // Puesto en el grupo; null = sin registros.
    position: number | null;
    // Parte del total del grupo, de 0 a 1.
    share: number;
}

// `records` trae solo lo que cuenta: del tipo, de los integrantes y del periodo.
export function rankMembers(members: GroupMember[], records: ActivityRecord[], type: ActivityType): MemberProgress[] {
    const byMember = new Map<string, ActivityRecord[]>();
    records.forEach((record) => {
        const own = byMember.get(record.userCode);
        if (own) own.push(record);
        else byMember.set(record.userCode, [record]);
    });
    const items = members.map((member) => ({ member, ...effortOf(byMember.get(member.userCode) ?? [], type) }));
    const groupTotal = items.reduce((sum, item) => sum + item.total, 0);
    // Sin registros vale menos que cualquier registro.
    const score = (item: Effort) => (item.activities === 0 ? -1 : item.total);

    return items
        // Por nombre primero: los empates quedan en orden alfabético.
        .sort((a, b) => fullName(a.member).localeCompare(fullName(b.member), "es"))
        .sort((a, b) => score(b) - score(a))
        .map((item, index) => ({
            ...item,
            position: item.activities === 0 ? null : index + 1,
            share: groupTotal > 0 ? item.total / groupTotal : 0,
        }));
}

export function formatShare(share: number): string {
    const percent = share * 100;
    return percent > 0 && percent < 0.1 ? "<0.1 %" : `${percent.toFixed(1)} %`;
}

export interface ProgressBar {
    label: string;
    value: number;
}

// Tramos del eje del tiempo, como en la app: semana por día; mes en bloques de
// 7 días; año y "todo" por mes (o por año si abarca más de dos).
// UC-502: separado de progressBars para que los grupos comparados compartan eje.
export interface TimeSlots {
    labels: string[];
    slotOf: (day: number) => number;
}

export function timeSlots(days: number[], mode: GroupPeriod, key: number): TimeSlots {
    if (mode === "week") return { labels: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"], slotOf: (day) => day - key };
    if (mode === "month") {
        const first = dayNumber(Math.floor(key / 12), key % 12, 1);
        const length = dayNumber(Math.floor(key / 12), (key % 12) + 1, 1) - first;
        return {
            labels: Array.from({ length: Math.ceil(length / 7) }, (_, index) => `S${index + 1}`),
            slotOf: (day) => Math.floor((day - first) / 7),
        };
    }
    if (mode === "year") {
        return {
            labels: MONTH_NAMES.map((name) => name.slice(0, 3)),
            slotOf: (day) => periodKey(day, "month") - key * 12,
        };
    }

    if (days.length === 0) return { labels: [], slotOf: () => -1 };
    const months = days.map((day) => periodKey(day, "month"));
    const first = Math.min(...months);
    const total = Math.max(...months) - first + 1;
    if (total <= 24) {
        return {
            labels: Array.from({ length: total }, (_, index) => shortMonth(first + index)),
            slotOf: (day) => periodKey(day, "month") - first,
        };
    }
    const year = Math.floor(first / 12);
    return {
        labels: Array.from({ length: Math.floor(Math.max(...months) / 12) - year + 1 }, (_, index) => String(year + index)),
        slotOf: (day) => periodKey(day, "year") - year,
    };
}

// Suma de un dato de las actividades en cada tramo.
export function slotTotals(
    records: ActivityRecord[], slots: TimeSlots, valueOf: (record: ActivityRecord) => number,
): number[] {
    const values = slots.labels.map(() => 0);
    records.forEach((record) => {
        const slot = slots.slotOf(activityDay(record));
        if (slot >= 0 && slot < values.length) values[slot] += valueOf(record);
    });
    return values;
}

// Total del grupo por tramo.
export function progressBars(records: ActivityRecord[], type: ActivityType, mode: GroupPeriod, key: number): ProgressBar[] {
    const slots = timeSlots(records.map(activityDay), mode, key);
    const totals = slotTotals(records, slots, (record) => contribution(record, type));
    return slots.labels.map((label, index) => ({ label, value: totals[index] }));
}

// Una porción de las donas de aporte.
export interface Slice {
    key: string;
    label: string;
    value: number;
}

// Hasta ocho porciones de mayor a menor (los colores de la paleta) y el resto junto.
export function topSlices(slices: Slice[], noun: string, maximum = 8): Slice[] {
    const sorted = slices.filter((slice) => slice.value > 0).sort((a, b) => b.value - a.value);
    // Si solo sobra una, se muestra con su nombre en lugar de "Otros".
    if (sorted.length <= maximum + 1) return sorted;
    const rest = sorted.slice(maximum);
    return [...sorted.slice(0, maximum), {
        key: "resto",
        label: `Otros (${rest.length} ${noun})`,
        value: rest.reduce((sum, slice) => sum + slice.value, 0),
    }];
}

// Aporte por vicerrectoría, dirección o escuela, o por subárea del grupo elegido.
export function contributionByGroup(ranking: MemberProgress[], groups: Group[], groupID: number | null): Slice[] {
    const totals = new Map(ranking.map((item) => [item.member.userCode, item.total]));
    return groupBuckets(ranking.map((item) => item.member), groups, groupID).map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        value: bucket.members.reduce((sum, member) => sum + (totals.get(member.userCode) ?? 0), 0),
    }));
}

export const contributionByMember = (ranking: MemberProgress[]): Slice[] => ranking.map((item) => ({
    key: item.member.userCode,
    label: fullName(item.member) || item.member.userCode,
    value: item.total,
}));
