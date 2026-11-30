// UC-301 + UC-601: tabla a exportar del listado antropométrico. No cambia los datos.
import type { Anthropometric } from "../../../models/anthropometric";
import type { ExportCell, ExportTable, ValueMode } from "../../../models/export";
import type { Group } from "../../../models/group";
import { columnLabel, FIELDS, formatValue, readValue } from "../anthropometrics/anthroFields";
import { filterRecords, searchRecords, sortRecords, type AnthroQuery, type AnthroSortKey } from "../anthropometrics/anthroQuery";
import { formatInstant, fullName, genderLabel, NO_DATA } from "../users/userLabels";

// Columnas del listado, con su valor como en la web o como en la base.
export const ANTHRO_COLUMNS: {
    id: AnthroSortKey;
    label: string;
    web: (record: Anthropometric) => ExportCell;
    database: (record: Anthropometric) => ExportCell;
}[] = [
    { id: "userCode", label: "Matrícula", web: (r) => r.userCode, database: (r) => r.userCode },
    { id: "name", label: "Nombre completo", web: (r) => fullName(r) || NO_DATA, database: (r) => fullName(r) || null },
    { id: "gender", label: "Género", web: genderLabel, database: (r) => r.gender },
    { id: "age", label: "Edad", web: (r) => r.age ?? NO_DATA, database: (r) => r.age },
    ...FIELDS.map((field) => ({
        id: field.id,
        label: columnLabel(field),
        web: (r: Anthropometric): ExportCell => formatValue(readValue(r, field.id), field.decimals),
        // En la base, los datos avanzados que faltan están guardados como 0.
        database: (r: Anthropometric): ExportCell => r[field.id],
    })),
    { id: "registeredAt", label: "Fecha de registro", web: (r) => formatInstant(r.registeredAt), database: (r) => r.registeredAt },
];

export function anthroListTable(
    records: Anthropometric[], groups: Group[] | null, query: AnthroQuery,
    columnIDs: ReadonlySet<string>, mode: ValueMode,
): ExportTable {
    const columns = ANTHRO_COLUMNS.filter((column) => columnIDs.has(column.id));
    const results = sortRecords(
        searchRecords(filterRecords(records, groups, query), query.search), query.sortKey, query.order);
    const group = groups?.find((item) => item.groupID === query.groupID)?.name;
    const filters = [
        query.search.trim() && `Búsqueda: ${query.search.trim()}`,
        query.memberType && `Tipo de miembro: ${query.memberType}`,
        query.gender && `Género: ${query.gender}`,
        group && `Grupo: ${group}`,
    ].filter(Boolean);

    return {
        title: "Antropometría",
        fileName: "antropometria",
        summary: `${results.length} registros · Filtros: ${filters.length === 0 ? "ninguno" : filters.join(", ")}`,
        columns: columns.map((column) => column.label),
        rows: columns.length === 0 ? [] : results.map((record) => columns.map((column) => column[mode](record))),
    };
}
