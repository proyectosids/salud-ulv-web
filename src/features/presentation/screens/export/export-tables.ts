// UC-602: ayudas para armar las tablas a exportar.
import type { ExportBundle, ExportTable } from "../../../../core/models/export";
import type { StatisticsTableData } from "../../shared/components/statistics-table";

// Lo de UC-601: una sola tabla, con su título y filtros.
export const singleTable = (table: ExportTable): Omit<ExportBundle, "charts"> =>
    ({ title: table.title, fileName: table.fileName, summary: table.summary, tables: [table] });

// Una tabla de estadísticas de la web como tabla a exportar.
export const statisticsExport = (table: StatisticsTableData, summary: string, fileName: string): ExportTable => ({
    title: table.caption, fileName, summary, columns: table.head, rows: table.rows,
});
