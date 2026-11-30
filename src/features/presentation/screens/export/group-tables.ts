// UC-602: tablas a exportar de la consulta de un grupo y de la comparación.
import { formatDuration } from "../../../../core/application/usecases/activities/activityColumns";
import { changeFrom } from "../../../../core/application/usecases/groups/compareGroups";
import { formatShare, measureName, type MemberProgress } from "../../../../core/application/usecases/groups/groupProgress";
import { fullName, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { ExportCell, ExportTable } from "../../../../core/models/export";
import type { CompareRow } from "../groups/compare-table";
import { percentText, signed, type ComparedGroup } from "../groups/compare-types";
import { formatContribution } from "../groups/group-plots";

const number = (value: number, digits: number) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

interface RankingColumn {
    id: string;
    label: string;
    web: (item: MemberProgress) => ExportCell;
    database: (item: MemberProgress) => ExportCell;
}

// Las columnas de "Integrantes por aporte".
export function rankingColumns(type: ActivityType): RankingColumn[] {
    const walk = type === "walk";
    // Sin registros en el periodo no hay cifras.
    const figure = (item: MemberProgress, value: ExportCell, empty: ExportCell = "—") =>
        (item.activities === 0 ? empty : value);

    return [
        { id: "position", label: "Puesto", web: (i) => i.position ?? "—", database: (i) => i.position },
        { id: "userCode", label: "Matrícula", web: (i) => i.member.userCode, database: (i) => i.member.userCode },
        {
            id: "name", label: "Nombre completo", web: (i) => fullName(i.member) || NO_DATA,
            database: (i) => fullName(i.member) || null,
        },
        {
            id: "group", label: "Grupo ULV", web: (i) => i.member.groupName ?? "Sin grupo",
            database: (i) => i.member.groupName,
        },
        {
            id: "score", label: walk ? measureName(type) : `${measureName(type)} (km)`,
            web: (i) => figure(i, formatContribution(i.total, type), "Sin registros"),
            database: (i) => figure(i, i.total, null),
        },
        {
            id: "share", label: "% del grupo", web: (i) => figure(i, formatShare(i.share)),
            database: (i) => figure(i, i.share * 100, null),
        },
        ...(walk ? [{
            id: "distance", label: "Distancia (km)", web: (i: MemberProgress) => figure(i, number(i.distanceKm, 2)),
            database: (i: MemberProgress) => figure(i, i.distanceKm, null),
        }] : []),
        {
            id: "time", label: "Tiempo", web: (i) => figure(i, formatDuration(i.durationMs)),
            database: (i) => figure(i, i.durationMs, null),
        },
        {
            id: "calories", label: "Calorías (kcal)", web: (i) => figure(i, number(i.calories, 0)),
            database: (i) => figure(i, i.calories, null),
        },
        { id: "activities", label: "Actividades", web: (i) => i.activities, database: (i) => i.activities },
    ];
}

// La tabla de la comparación, con la diferencia y el % de cambio como en la web.
export function compareExportTable(
    title: string, head: string, groups: ComparedGroup[], rows: CompareRow[], summary: string,
    { difference = true, percent = true } = {},
): ExportTable {
    const columns = [head, ...groups.flatMap((group, index) => [
        index === 0 ? `${group.name} (base)` : group.name,
        ...(index > 0 && difference ? [`Diferencia · ${group.name}`] : []),
        ...(index > 0 && percent ? [`% de cambio · ${group.name}`] : []),
    ])];

    return {
        title,
        fileName: "comparacion",
        summary,
        columns,
        rows: rows.map((row) => [row.label, ...row.cells.flatMap((cell, index): ExportCell[] => {
            const change = index === 0 || row.compare === false ? null
                : changeFrom(row.cells[0]?.value ?? null, cell?.value ?? null);
            const text = cell == null ? "Sin datos" : cell.detail ? `${cell.text} (${cell.detail})` : cell.text;
            return [
                text,
                ...(index > 0 && difference
                    ? [change == null || !row.difference ? "—" : signed(change.difference, row.difference)] : []),
                ...(index > 0 && percent ? [change == null ? "—" : percentText(change.percent)] : []),
            ];
        })]),
    };
}
