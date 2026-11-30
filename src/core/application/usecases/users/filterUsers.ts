// Búsqueda, filtros y orden del listado. No modifica los datos recibidos.
import type { UserRecord } from "../../../models/user-record";
import { fullName, genderLabel, memberTypeLabel } from "./userLabels";

// Columnas por las que se puede ordenar, y el sentido.
export type SortKey =
    "userCode" | "name" | "gender" | "age" | "dateOfBirth" | "memberType" | "groupName" | "registeredAt";
export type SortOrder = "asc" | "desc";

// Filtros elegidos en pantalla.
export interface UserFilters {
    /** Grupo elegido y todos los que cuelgan de él; null = todos. */
    groupIDs: ReadonlySet<number> | null;
    /** "" = todos. */
    memberType: string;
    gender: string;
}

// Sin acentos ni mayúsculas: "jose" encuentra "José".
export const normalize = (value: string) =>
    value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

// Deja a quienes cumplen a la vez grupo, tipo de miembro y género.
// UC-301: genéricas para filtrar también registros antropométricos.
export function filterUsers<T extends UserRecord>(users: T[], filters: UserFilters): T[] {
    return users.filter((user) =>
        (filters.groupIDs == null || (user.groupID != null && filters.groupIDs.has(user.groupID)))
        && (filters.memberType === "" || memberTypeLabel(user) === filters.memberType)
        && (filters.gender === "" || genderLabel(user) === filters.gender));
}

// Coincide la matrícula, o el nombre con todas las palabras escritas.
export function searchUsers<T extends UserRecord>(users: T[], search: string): T[] {
    const text = normalize(search);
    if (text === "") return users;

    // Cada palabra escrita debe aparecer en el nombre, en cualquier orden.
    const words = text.split(/\s+/);
    return users.filter((user) => {
        const name = normalize(fullName(user));
        return normalize(user.userCode).includes(text) || words.every((word) => name.includes(word));
    });
}

// Valor con el que se compara cada columna.
function sortValue(user: UserRecord, key: SortKey): string | number | null {
    if (key === "name") return fullName(user) || null;
    if (key === "gender") return user.gender;
    if (key === "memberType") return user.memberType == null ? null : memberTypeLabel(user);
    return user[key];
}

// Los registros sin el dato quedan al final en ambos sentidos.
export function sortUsers(users: UserRecord[], key: SortKey, order: SortOrder): UserRecord[] {
    // 1 = ascendente, -1 = descendente.
    const direction = order === "asc" ? 1 : -1;
    return [...users].sort((a, b) => {
        const x = sortValue(a, key);
        const y = sortValue(b, key);
        // Si falta el dato, esa fila va al final.
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        // Los números se restan; los textos se comparan en español.
        if (typeof x === "number" && typeof y === "number") return (x - y) * direction;
        return String(x).localeCompare(String(y), "es", { numeric: true }) * direction;
    });
}
