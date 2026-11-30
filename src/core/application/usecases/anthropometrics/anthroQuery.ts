// UC-301: búsqueda, filtros y orden de los registros. No modifica los datos.
import type { Anthropometric } from "../../../models/anthropometric";
import type { Group } from "../../../models/group";
import { filterUsers, searchUsers, type SortOrder } from "../users/filterUsers";
import { groupWithDescendants } from "../users/groupSummary";
import { fullName } from "../users/userLabels";
import { FIELDS, readValue, type FieldID } from "./anthroFields";

export type AnthroSortKey = "userCode" | "name" | "gender" | "age" | FieldID | "registeredAt";

export interface AnthroQuery {
    search: string;
    groupID: number | null;
    memberType: string;
    gender: string;
    sortKey: AnthroSortKey;
    order: SortOrder;
}

// Al empezar: lo más reciente primero.
export const EMPTY_ANTHRO_QUERY: AnthroQuery =
    { search: "", groupID: null, memberType: "", gender: "", sortKey: "registeredAt", order: "desc" };

// Registros que cumplen grupo, tipo de miembro y género (sin búsqueda ni orden).
export function filterRecords(records: Anthropometric[], groups: Group[] | null, query: AnthroQuery): Anthropometric[] {
    return filterUsers(records, {
        groupIDs: query.groupID == null || groups == null ? null : groupWithDescendants(groups, query.groupID),
        memberType: query.memberType,
        gender: query.gender,
    });
}

// Si lo escrito es una matrícula exacta, solo esa persona; si no, como en Usuarios.
export function searchRecords(records: Anthropometric[], search: string): Anthropometric[] {
    const text = search.trim().toLowerCase();
    const exact = records.filter((record) => record.userCode.toLowerCase() === text);
    return exact.length > 0 ? exact : searchUsers(records, search);
}

function sortValue(record: Anthropometric, key: AnthroSortKey): string | number | null {
    if (key === "userCode" || key === "registeredAt") return record[key];
    if (key === "name") return fullName(record) || null;
    if (key === "gender") return record.gender;
    return FIELDS.some((field) => field.id === key) ? readValue(record, key as FieldID) : record.age;
}

// Los registros sin el dato quedan al final en ambos sentidos.
export function sortRecords(records: Anthropometric[], key: AnthroSortKey, order: SortOrder): Anthropometric[] {
    const direction = order === "asc" ? 1 : -1;
    return [...records].sort((a, b) => {
        const x = sortValue(a, key);
        const y = sortValue(b, key);
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        if (typeof x === "number" && typeof y === "number") return (x - y) * direction;
        return String(x).localeCompare(String(y), "es", { numeric: true }) * direction;
    });
}

// El registro más reciente de cada persona (UC-302 calcula con estos).
export function latestPerUser(records: Anthropometric[]): Anthropometric[] {
    const latest = new Map<string, Anthropometric>();
    records.forEach((record) => {
        const current = latest.get(record.userCode);
        if (!current || record.registeredAt > current.registeredAt) latest.set(record.userCode, record);
    });
    return [...latest.values()];
}

export const countUsers = (records: Anthropometric[]) => new Set(records.map((record) => record.userCode)).size;
