// UC-601: arma las tablas a exportar de la sección Usuarios. No cambia los datos.
import type { ExportCell, ExportTable, ValueMode } from "../../../models/export";
import type { Group } from "../../../models/group";
import type { UserRecord } from "../../../models/user-record";
import { filterUsers, searchUsers, sortUsers, type SortKey, type SortOrder } from "../users/filterUsers";
import { countByGroup, groupWithDescendants } from "../users/groupSummary";
import { formatDay, formatInstant, fullName, genderLabel, memberTypeLabel, NO_DATA } from "../users/userLabels";
import { ageStatistics, attributeCounts } from "../users/userStatistics";

// Búsqueda, filtros y orden con los que se exporta.
export interface UserQuery {
    search: string;
    groupID: number | null;
    memberType: string;
    gender: string;
    sortKey: SortKey;
    order: SortOrder;
}

export const EMPTY_USER_QUERY: UserQuery =
    { search: "", groupID: null, memberType: "", gender: "", sortKey: "userCode", order: "asc" };

// Columnas de la lista: las mismas de la web, con su valor en cada modo.
export const USER_COLUMNS: {
    id: SortKey;
    label: string;
    web: (user: UserRecord) => ExportCell;
    database: (user: UserRecord) => ExportCell;
}[] = [
    { id: "userCode", label: "Matrícula", web: (u) => u.userCode, database: (u) => u.userCode },
    { id: "name", label: "Nombre completo", web: (u) => fullName(u) || NO_DATA, database: (u) => fullName(u) || null },
    { id: "gender", label: "Género", web: genderLabel, database: (u) => u.gender },
    { id: "age", label: "Edad", web: (u) => u.age ?? NO_DATA, database: (u) => u.age },
    { id: "dateOfBirth", label: "Fecha de nacimiento", web: (u) => formatDay(u.dateOfBirth), database: (u) => u.dateOfBirth },
    { id: "memberType", label: "Tipo de miembro", web: memberTypeLabel, database: (u) => u.memberType },
    { id: "groupName", label: "Grupo ULV", web: (u) => u.groupName ?? "Sin grupo", database: (u) => u.groupName },
    { id: "registeredAt", label: "Fecha de registro", web: (u) => formatInstant(u.registeredAt), database: (u) => u.registeredAt },
];

// Apartados de las estadísticas (solo cifras; las gráficas se agregarán después).
export type StatBlock = "basic" | "groups" | "age" | "attributes";

export const STAT_BLOCKS: { id: StatBlock; label: string }[] = [
    { id: "basic", label: "Estadísticas básicas" },
    { id: "groups", label: "Usuarios por grupo" },
    { id: "age", label: "Edad" },
    { id: "attributes", label: "Atributos" },
];

// Usuarios que cumplen los filtros (sin la búsqueda ni el orden).
export function filteredUsers(users: UserRecord[], groups: Group[] | null, query: UserQuery): UserRecord[] {
    return filterUsers(users, {
        groupIDs: query.groupID == null || groups == null ? null : groupWithDescendants(groups, query.groupID),
        memberType: query.memberType,
        gender: query.gender,
    });
}

// Texto con los filtros aplicados, para dejarlo escrito en el archivo.
function describe(count: number, groups: Group[] | null, query: UserQuery, search: string): string {
    const group = groups?.find((item) => item.groupID === query.groupID)?.name;
    const filters = [
        search.trim() && `Búsqueda: ${search.trim()}`,
        query.memberType && `Tipo de miembro: ${query.memberType}`,
        query.gender && `Género: ${query.gender}`,
        group && `Grupo: ${group}`,
    ].filter(Boolean);
    return `${count} usuarios · Filtros: ${filters.length === 0 ? "ninguno" : filters.join(", ")}`;
}

// Lista de usuarios: columnas elegidas, en el orden de la web.
export function userListTable(
    users: UserRecord[], groups: Group[] | null, query: UserQuery, columnIDs: ReadonlySet<string>, mode: ValueMode,
): ExportTable {
    const columns = USER_COLUMNS.filter((column) => columnIDs.has(column.id));
    const results = sortUsers(searchUsers(filteredUsers(users, groups, query), query.search), query.sortKey, query.order);

    return {
        title: "Lista de usuarios",
        fileName: "usuarios",
        summary: describe(results.length, groups, query, query.search),
        columns: columns.map((column) => column.label),
        rows: columns.length === 0 ? [] : results.map((user) => columns.map((column) => column[mode](user))),
    };
}

// Estadísticas en tres columnas: apartado, dato y valor. La búsqueda no aplica,
// igual que en la web.
export function userStatisticsTable(
    users: UserRecord[], groups: Group[] | null, query: UserQuery, blocks: ReadonlySet<string>, mode: ValueMode,
): ExportTable {
    const list = filteredUsers(users, groups, query);
    // En la web las cifras se muestran con un decimal; en la base, completas.
    const number = (value: number | null): ExportCell => {
        if (mode === "database") return value;
        return value == null ? "—" : Math.round(value * 10) / 10;
    };
    const percentage = (value: number): ExportCell => (mode === "database" ? value : `${number(value)}%`);
    const ofType = (type: string) => list.filter((user) => memberTypeLabel(user) === type);
    const ofGender = (gender: string) => list.filter((user) => genderLabel(user) === gender);

    const build: Record<StatBlock, () => [string, ExportCell][]> = {
        basic: () => {
            const ages = ageStatistics(list);
            const shares: [string, UserRecord[]][] = [
                ["Estudiantes", ofType("Estudiante")], ["Empleados", ofType("Empleado")],
                ["Femenino", ofGender("Femenino")], ["Masculino", ofGender("Masculino")],
            ];
            return [
                ["Usuarios", list.length],
                ["Media de edad", number(ages.mean)],
                ["Mediana de edad", number(ages.median)],
                ...shares.flatMap(([label, values]): [string, ExportCell][] => [
                    [label, values.length],
                    [`${label} (porcentaje)`, percentage((values.length * 100) / list.length)],
                ]),
            ];
        },
        groups: () => groups == null ? [] : countByGroup(list, groups, query.groupID)
            .sort((a, b) => b.count - a.count)
            .map((item) => [item.label, item.count]),
        age: () => {
            const columns: [string, UserRecord[]][] = [
                ["Todos", list], ["Femenino", ofGender("Femenino")], ["Masculino", ofGender("Masculino")],
                ["Estudiantes", ofType("Estudiante")], ["Empleados", ofType("Empleado")],
            ];
            const rows = [
                ["Usuarios con edad", "count"], ["Media", "mean"], ["Mediana", "median"],
                ["Desviación estándar", "deviation"], ["Máximo", "max"], ["Mínimo", "min"], ["Rango", "range"],
            ] as const;
            return columns.flatMap(([column, values]) => {
                const stats = ageStatistics(values);
                return rows.map(([label, key]): [string, ExportCell] => [`${label} · ${column}`, number(stats[key])]);
            });
        },
        attributes: () => attributeCounts(list).flatMap((item): [string, ExportCell][] => [
            [`${item.attribute} · ${item.value}`, item.count],
            [`${item.attribute} · ${item.value} (porcentaje)`, percentage(item.percentage)],
        ]),
    };

    // Sin usuarios no hay nada que exportar (no se mandan puros ceros).
    const rows = list.length === 0 ? [] : STAT_BLOCKS
        .filter((block) => blocks.has(block.id))
        .flatMap((block) => build[block.id]().map(([label, value]): ExportCell[] => [block.label, label, value]));

    return {
        title: "Estadísticas",
        fileName: "estadisticas",
        summary: describe(list.length, groups, query, ""),
        columns: ["Apartado", "Dato", "Valor"],
        rows,
    };
}
