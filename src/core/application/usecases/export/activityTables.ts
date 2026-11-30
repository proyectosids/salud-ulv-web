// UC-601: arma la tabla a exportar de actividades físicas. No cambia los datos.
import type { ActivityRecord, ActivityType } from "../../../models/activity-record";
import type { ExportTable, ValueMode } from "../../../models/export";
import type { Group } from "../../../models/group";
import { ACTIVITY_LABELS, activityColumns, formatActivityDate, RECORDING_MODE_LABELS } from "../activities/activityColumns";
import { queryActivities, type ActivityQuery } from "../activities/filterActivities";

// Texto con los filtros aplicados, para dejarlo escrito en el archivo.
function describe(count: number, type: ActivityType, groups: Group[] | null, query: ActivityQuery): string {
    const group = groups?.find((item) => item.groupID === query.groupID)?.name;
    // Solo la fecha, sin la hora.
    const day = (value: string) => formatActivityDate(value).slice(0, 10);
    const filters = [
        query.search.trim() && `Búsqueda: ${query.search.trim()}`,
        query.memberType && `Tipo de miembro: ${query.memberType}`,
        query.gender && `Género: ${query.gender}`,
        group && `Grupo: ${group}`,
        query.from && `Desde: ${day(query.from)}`,
        query.to && `Hasta: ${day(query.to)}`,
        type === "walk" && query.mode && `Modo: ${RECORDING_MODE_LABELS[query.mode]}`,
    ].filter(Boolean);
    const total = `${count} ${count === 1 ? "actividad" : "actividades"}`;
    return `${total} · Filtros: ${filters.length === 0 ? "ninguno" : filters.join(", ")}`;
}

// Un archivo por tipo: las columnas elegidas, en el orden de la web.
export function activityListTable(
    records: ActivityRecord[], groups: Group[] | null, type: ActivityType, query: ActivityQuery,
    columnIDs: ReadonlySet<string>, mode: ValueMode,
): ExportTable {
    const columns = activityColumns(type).filter((column) => columnIDs.has(column.id));
    const results = queryActivities(records, groups, query, type);

    return {
        title: `Actividades de ${ACTIVITY_LABELS[type].toLowerCase()}`,
        fileName: `actividades_${ACTIVITY_LABELS[type].toLowerCase()}`,
        summary: describe(results.length, type, groups, query),
        columns: columns.map((column) => column.label),
        rows: columns.length === 0 ? [] : results.map((record) => columns.map((column) => column[mode](record))),
    };
}
