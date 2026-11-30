// Búsqueda, filtros y orden de las actividades. No modifica los datos recibidos.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { Group } from "../../../models/group";
import type { UserRecord } from "../../../models/user-record";
import { searchUsers, type SortOrder } from "../users/filterUsers";
import { groupWithDescendants } from "../users/groupSummary";
import { genderLabel, memberTypeLabel } from "../users/userLabels";
import { activityColumns, type ActivityColumnID } from "./activityColumns";

// Búsqueda, filtros y orden elegidos en pantalla ("" = todos).
export interface ActivityQuery {
    search: string;
    memberType: string;
    gender: string;
    groupID: number | null;
    // Periodo, como AAAA-MM-DD e incluyendo ambos días.
    from: string;
    to: string;
    // Solo caminata: "manual" o "automatic".
    mode: string;
    sortKey: ActivityColumnID;
    order: SortOrder;
}

// Las actividades más recientes primero.
export const EMPTY_ACTIVITY_QUERY: ActivityQuery = {
    search: "", memberType: "", gender: "", groupID: null, from: "", to: "", mode: "",
    sortKey: "registeredAt", order: "desc",
};

// Si lo escrito es una matrícula exacta, solo esa persona; si no, como en
// Usuarios. Mismo criterio que en Antropometría.
export function searchRecords<T extends UserRecord>(records: T[], search: string): T[] {
    const text = search.trim().toLowerCase();
    const exact = records.filter((record) => record.userCode.toLowerCase() === text);
    return exact.length > 0 ? exact : searchUsers(records, search);
}

// Deja las actividades que cumplen todos los filtros (sin la búsqueda).
export function filterActivities(
    records: ActivityRecord[], groups: Group[] | null, query: ActivityQuery, type: ActivityType,
): ActivityRecord[] {
    const groupIDs = query.groupID == null || groups == null ? null : groupWithDescendants(groups, query.groupID);

    return records.filter((record) => {
        // El día es el del teléfono, así que se compara el texto de la fecha.
        const day = record.registeredAt.slice(0, 10);
        return (groupIDs == null || (record.groupID != null && groupIDs.has(record.groupID)))
            && (query.memberType === "" || memberTypeLabel(record) === query.memberType)
            && (query.gender === "" || genderLabel(record) === query.gender)
            && (query.from === "" || day >= query.from)
            && (query.to === "" || day <= query.to)
            && (type !== "walk" || query.mode === "" || record.recordingMode === query.mode);
    });
}

// Los registros sin el dato quedan al final en ambos sentidos.
export function sortActivities(
    records: ActivityRecord[], type: ActivityType, key: ActivityColumnID, order: SortOrder,
): ActivityRecord[] {
    const columns = activityColumns(type);
    // Si el tipo no tiene esa columna, se ordena por fecha.
    const column = columns.find((item) => item.id === key) ?? columns.find((item) => item.id === "registeredAt")!;
    const direction = order === "asc" ? 1 : -1;

    return [...records].sort((a, b) => {
        const x = column.value(a);
        const y = column.value(b);
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        if (typeof x === "number" && typeof y === "number") return (x - y) * direction;
        return String(x).localeCompare(String(y), "es", { numeric: true }) * direction;
    });
}

// Lo que muestra el listado: filtros, búsqueda y orden.
export function queryActivities(
    records: ActivityRecord[], groups: Group[] | null, query: ActivityQuery, type: ActivityType,
): ActivityRecord[] {
    const found = searchRecords(filterActivities(records, groups, query, type), query.search);
    return sortActivities(found, type, query.sortKey, query.order);
}
