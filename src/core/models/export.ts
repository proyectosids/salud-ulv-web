// UC-601: exportación de datos.
// UC-602: se agregaron las gráficas y el plan de archivos.
import type { ExportChart } from "./chart";

export type ExportFormat = "csv" | "xlsx" | "pdf";

// "web": los valores como se ven en el sitio. "database": como están guardados.
export type ValueMode = "web" | "database";

export type ExportCell = string | number | null;

// Contenido de un archivo, sin importar la sección ni el formato.
export interface ExportTable {
    // Título del PDF y nombre de la hoja.
    title: string;
    // Parte del nombre del archivo, sin fecha ni extensión.
    fileName: string;
    // Cuántos registros y con qué filtros.
    summary: string;
    columns: string[];
    rows: ExportCell[][];
}

// UC-602: las gráficas se exportan en PDF o como imagen.
export type ChartFormat = "pdf" | "png";

// Todo lo que una sección ofrece descargar.
export interface ExportBundle {
    title: string;
    // Parte del nombre de los archivos, sin fecha ni extensión.
    fileName: string;
    // Cuántos registros y con qué filtros.
    summary: string;
    tables: ExportTable[];
    charts: ExportChart[];
}

// Qué se pidió: null = no se descarga esa parte.
export interface ExportChoice {
    data: ExportFormat | null;
    charts: ChartFormat | null;
}

// Un archivo que se va a generar, con lo que lleva dentro.
export interface PlannedFile {
    fileName: string;
    format: ExportFormat | "png";
    title: string;
    summary: string;
    tables: ExportTable[];
    charts: ExportChart[];
}
