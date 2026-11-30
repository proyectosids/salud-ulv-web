// UC-601 y UC-602: qué archivos salen de lo elegido y su descarga.
import type { ExportBundle, ExportChoice, ExportTable, PlannedFile } from "../../../models/export";
import type { IExportRepo } from "../../repos/export-repo";
import type { IExportData } from "../../repos/usecases/export-usecases";

// Caso de uso: descargar datos, gráficas o ambos en los formatos elegidos.
export class ExportDataUseCase implements IExportData {
    private readonly repo: IExportRepo;

    constructor(repo: IExportRepo) { this.repo = repo }

    async execute(bundle: ExportBundle, choice: ExportChoice): Promise<string[]> {
        const files = planFiles(bundle, choice, new Date());
        if (files.length === 0) throw new Error("No hay datos a exportar.");

        await this.repo.save(files);
        return files.map((file) => file.fileName);
    }
}

// "salud-ulv_usuarios_2026-11-27.csv", con la fecha local.
export function exportFileName(name: string, format: PlannedFile["format"], date: Date): string {
    const two = (value: number) => String(value).padStart(2, "0");
    const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
    return `salud-ulv_${name}_${day}.${format}`;
}

// "Histograma · Peso (kg)" → "histograma-peso-kg", para el nombre de un archivo.
export const slug = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

const hasRows = (table: ExportTable) => table.rows.length > 0 && table.columns.length > 0;

// Reglas: datos y gráficas en PDF salen en un solo reporte; en otro caso, por
// separado. Cada CSV lleva una tabla y cada PNG una gráfica.
export function planFiles(bundle: ExportBundle, choice: ExportChoice, date: Date): PlannedFile[] {
    const tables = choice.data ? bundle.tables.filter(hasRows) : [];
    const charts = choice.charts ? bundle.charts : [];
    const two = (value: number) => String(value).padStart(2, "0");

    const file = (
        name: string, format: PlannedFile["format"], content: Partial<Pick<PlannedFile, "tables" | "charts" | "title">>,
    ): PlannedFile => ({
        fileName: exportFileName(name, format, date), format, title: bundle.title, summary: bundle.summary,
        tables: [], charts: [], ...content,
    });

    if (tables.length > 0 && charts.length > 0 && choice.data === "pdf" && choice.charts === "pdf") {
        return [file(`${bundle.fileName}_reporte`, "pdf", { tables, charts })];
    }

    const files: PlannedFile[] = [];
    if (tables.length > 0 && choice.data === "csv" && tables.length > 1) {
        files.push(...tables.map((table, index) => file(
            `${bundle.fileName}_${two(index + 1)}-${slug(table.title)}`, "csv", { tables: [table] })));
    } else if (tables.length > 0) {
        files.push(file(bundle.fileName, choice.data!, { tables }));
    }

    if (charts.length > 0 && choice.charts === "pdf") {
        files.push(file(`${bundle.fileName}_graficas`, "pdf", { charts }));
    } else if (charts.length > 0) {
        files.push(...charts.map((chart, index) => file(
            `${bundle.fileName}_grafica-${two(index + 1)}-${slug(chart.title)}`, "png",
            { charts: [chart], title: bundle.title })));
    }

    return files;
}
