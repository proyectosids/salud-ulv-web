// Árbol de grupos ULV y usuarios por grupo para las gráficas.
import type { Group } from "../../../models/group";
import type { UserRecord } from "../../../models/user-record";
import { normalize } from "./filterUsers";

// Una barra o porción de las gráficas.
export interface GroupCount {
    key: string;
    label: string;
    count: number;
}

// Hijos directos de un grupo.
const childrenOf = (groups: Group[], parentID: number | null) =>
    groups.filter((group) => group.parentGroupID === parentID);

// El grupo y todo lo que cuelga de él.
export function groupWithDescendants(groups: Group[], groupID: number): Set<number> {
    const ids = new Set([groupID]);
    // Recorre el árbol hacia abajo usando una pila de grupos por revisar.
    const pending = [groupID];
    while (pending.length > 0) {
        for (const child of childrenOf(groups, pending.pop()!)) {
            if (!ids.has(child.groupID)) {
                ids.add(child.groupID);
                pending.push(child.groupID);
            }
        }
    }
    return ids;
}

// Primer nivel visible: si la única raíz solo agrupa (Rectoría), sus hijos
// (vicerrectorías y direcciones). Mismo criterio que la app móvil.
export function topLevel(groups: Group[]): Group[] {
    let level = childrenOf(groups, null);
    while (level.length === 1 && !level[0].isJoinable) {
        const children = childrenOf(groups, level[0].groupID);
        if (children.length === 0) break;
        level = children;
    }
    // Primero las que solo agrupan (vicerrectorías), después las direcciones.
    return [...level].sort((a, b) => Number(a.isJoinable) - Number(b.isJoinable));
}

// Opciones del siguiente selector en cascada.
export function subgroups(groups: Group[], groupID: number): Group[] {
    return childrenOf(groups, groupID);
}

// Del primer nivel visible hasta el grupo elegido.
export function groupPath(groups: Group[], groupID: number | null): number[] {
    // Sube de padre en padre hasta llegar al primer nivel visible.
    const first = new Set(topLevel(groups).map((group) => group.groupID));
    const path: number[] = [];
    let current = groups.find((group) => group.groupID === groupID);
    while (current) {
        path.unshift(current.groupID);
        if (first.has(current.groupID)) break;
        const parentID = current.parentGroupID;
        current = groups.find((group) => group.groupID === parentID);
    }
    return path;
}

// Resultado del buscador de grupos.
export interface GroupMatch {
    groupID: number;
    name: string;
    /** Superiores desde el primer nivel visible, para distinguir nombres parecidos. */
    path: string[];
}

// Grupos cuyo nombre contiene todas las palabras escritas (sin acentos). Los que
// empiezan por el texto van primero. No incluye lo que está sobre el primer
// nivel (Rectoría), que equivale a no filtrar.
export function searchGroups(groups: Group[], search: string): GroupMatch[] {
    const text = normalize(search);
    if (text === "") return [];

    const words = text.split(/\s+/);
    // Nombres por id (para armar la ruta) y orden de los resultados.
    const names = new Map(groups.map((group) => [group.groupID, group.name]));
    const first = new Set(topLevel(groups).map((group) => group.groupID));
    const rank = (match: GroupMatch) => (normalize(match.name).startsWith(text) ? 0 : 1);

    return groups
        .filter((group) => words.every((word) => normalize(group.name).includes(word)))
        .flatMap((group): GroupMatch[] => {
            const path = groupPath(groups, group.groupID);
            if (!first.has(path[0])) return [];
            return [{
                groupID: group.groupID,
                name: group.name,
                path: path.slice(0, -1).map((id) => names.get(id) ?? ""),
            }];
        })
        .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "es"));
}

// Grupos de otro tipo que su superior: las escuelas.
function schools(groups: Group[]): Group[] {
    const byID = new Map(groups.map((group) => [group.groupID, group]));
    return groups.filter((group) => {
        const parent = byID.get(group.parentGroupID ?? -1);
        return parent !== undefined && parent.typeID !== group.typeID;
    });
}

// Identificadores de las barras "Sin grupo" y "Otros".
export const UNASSIGNED_KEY = "sin-grupo";
export const OUTSIDE_KEY = "otros";

// Una barra con las filas que le tocan (UC-302 promedia sus valores).
export interface GroupBucket<T> {
    key: string;
    label: string;
    members: T[];
}

// Reparte por grupo en el nivel que corresponde. `users` ya viene filtrado.
// Sin grupo elegido: vicerrectorías y direcciones, con las escuelas aparte (no
// se suman a su vicerrectoría). Con uno elegido: sus subgrupos, con todo lo suyo.
export function groupBuckets<T extends UserRecord>(users: T[], groups: Group[], selectedID: number | null): GroupBucket<T>[] {
    // Qué grupos se grafican: los hijos del elegido, o el primer nivel.
    const selected = groups.find((group) => group.groupID === selectedID);
    const apart = selected ? [] : schools(groups);
    const apartIDs = new Set(apart.map((group) => group.groupID));
    const nodes = selected ? childrenOf(groups, selected.groupID) : [...topLevel(groups), ...apart];
    if (selected && nodes.length === 0) nodes.push(selected);

    // Junta los usuarios de cada grupo y recuerda a quién ya contó.
    const counted = new Set<T>();
    const buckets: GroupBucket<T>[] = nodes.map((node) => {
        const ids = groupWithDescendants(groups, node.groupID);
        let label = node.name;
        if (!apartIDs.has(node.groupID)) {
            apartIDs.forEach((id) => { if (ids.delete(id)) label = `${node.name} (sin escuelas)`; });
        }
        const inside = users.filter((user) => user.groupID != null && ids.has(user.groupID));
        inside.forEach((user) => counted.add(user));
        return { key: String(node.groupID), label, members: inside };
    });

    // Quienes no entraron en ninguna barra: sin grupo, o directamente en el elegido.
    const unassigned = users.filter((user) => user.groupID == null);
    const outside = users.filter((user) => user.groupID != null && !counted.has(user));
    if (outside.length > 0) {
        buckets.push({ key: OUTSIDE_KEY, label: selected ? `Directo en ${selected.name}` : "Otros grupos", members: outside });
    }
    if (unassigned.length > 0) buckets.push({ key: UNASSIGNED_KEY, label: "Sin grupo", members: unassigned });

    return buckets;
}

// Usuarios por grupo, para las gráficas de la sección Usuarios.
export function countByGroup(users: UserRecord[], groups: Group[], selectedID: number | null): GroupCount[] {
    return groupBuckets(users, groups, selectedID)
        .map(({ key, label, members }) => ({ key, label, count: members.length }));
}
