// UC-601: genera el archivo en el navegador; los datos no se envían a ningún lado.
// UC-602: también gráficas (PNG y PDF), libros con varias hojas y reportes.
import type { jsPDF } from "jspdf";
import type { IExportRepo } from "../../core/application/repos/export-repo";
import type { ExportChart } from "../../core/models/chart";
import type { ExportCell, ExportTable, PlannedFile } from "../../core/models/export";
import { drawChart, svgUrl, type DrawnChart } from "./chart-svg";

// Colores del encabezado (el azul de la app); los archivos no usan el tema.
const HEADER_COLOR = "#115566";
const HEADER_RGB: [number, number, number] = [17, 85, 102];

// Un texto que empieza así podría ejecutarse como fórmula al abrir el CSV.
const FORMULA_START = /^[=+\-@\t\r]/;

// Puntos de la imagen por cada punto del dibujo, para que se lea nítida.
const PNG_SCALE = 2;

// La fuente estándar del PDF no tiene estos signos: se escriben de otra forma.
const PDF_SIGNS: Record<string, string> = { "▲ ": "+", "▼ ": "-", "−": "-", "≥": ">=", "≤": "<=", "χ": "X" };
const pdfText = (value: ExportCell) =>
    (value == null ? "" : String(value)).replace(/▲ |▼ |−|≥|≤|χ/g, (sign) => PDF_SIGNS[sign]);

function csvCell(value: ExportCell): string {
    let text = value == null ? "" : String(value);
    if (typeof value === "string" && FORMULA_START.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// Texto del CSV. La marca inicial (BOM) hace que Excel lea bien los acentos.
export function toCsv(table: ExportTable): string {
    const lines = [table.columns, ...table.rows].map((row) => row.map(csvCell).join(","));
    return `\uFEFF${lines.join("\r\n")}\r\n`;
}

// Excel no admite nombres de hoja largos, repetidos ni con estos signos.
function sheetNames(tables: ExportTable[]): string[] {
    const used = new Set<string>();
    return tables.map((table) => {
        const base = table.title.replace(/[[\]:*?/\\]/g, " ").slice(0, 31).trim() || "Datos";
        let name = base;
        for (let number = 2; used.has(name.toLowerCase()); number++) name = `${base.slice(0, 27)} ${number}`;
        used.add(name.toLowerCase());
        return name;
    });
}

// Los textos se guardan como texto (no como fórmulas) y los números como números.
async function xlsxBlob(tables: ExportTable[]): Promise<Blob> {
    // Las librerías se cargan solo al descargar.
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    const names = sheetNames(tables);

    const sheets = tables.map((table, position) => {
        const header = table.columns.map((value) =>
            ({ value, fontWeight: "bold" as const, backgroundColor: HEADER_COLOR, textColor: "#ffffff" }));
        const rows = table.rows.map((row) => row.map((value) => (value === "" ? null : value)));
        // Ancho según el texto más largo de cada columna.
        const columns = table.columns.map((label, index) => ({
            width: Math.min(60, rows.reduce((max, row) => Math.max(max, String(row[index] ?? "").length), label.length) + 2),
        }));
        return { data: [header, ...rows], sheet: names[position], columns, stickyRowsCount: 1 };
    });

    return writeXlsxFile(sheets).toBlob();
}

// Convierte el dibujo en imagen. El PNG es el archivo que se descarga; dentro del
// PDF va en JPEG, que se incrusta mucho más rápido.
async function imageBlob({ svg, width, height }: DrawnChart, type: "image/png" | "image/jpeg"): Promise<Blob> {
    const image = new Image();
    image.src = svgUrl(svg);
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = width * PNG_SCALE;
    canvas.height = height * PNG_SCALE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("El navegador no pudo dibujar la gráfica.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo crear la imagen."))), type, 0.92));
}

const dataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
});

const MARGIN = 36;

// Gráficas del reporte: una debajo de otra, sin partirlas entre páginas.
async function addCharts(doc: jsPDF, charts: ExportChart[], startY: number): Promise<number> {
    const width = doc.internal.pageSize.getWidth() - MARGIN * 2;
    const height = doc.internal.pageSize.getHeight() - MARGIN * 2;
    let y = startY;

    for (const chart of charts) {
        // Los filtros ya van escritos en el encabezado del PDF.
        const drawn = drawChart(chart, "");
        const scale = Math.min(width / drawn.width, height / drawn.height, 0.75);
        const size = { width: drawn.width * scale, height: drawn.height * scale };
        if (y + size.height > doc.internal.pageSize.getHeight() - MARGIN) {
            doc.addPage();
            y = MARGIN;
        }
        const image = await dataUrl(await imageBlob(drawn, "image/jpeg"));
        doc.addImage(image, "JPEG", (doc.internal.pageSize.getWidth() - size.width) / 2, y, size.width, size.height,
            undefined, "FAST");
        y += size.height + 12;
    }

    return y;
}

// Hoja carta horizontal, con título, filtros y número de página.
async function pdfBlob(file: PlannedFile): Promise<Blob> {
    const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter", compress: true });
    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();
    // Con una sola tabla y sin gráficas, el título es el de la tabla (UC-601).
    const alone = file.charts.length === 0 && file.tables.length === 1 ? file.tables[0] : null;

    doc.setFontSize(14);
    doc.text(pdfText(`Salud ULV · ${alone?.title ?? file.title}`), MARGIN, MARGIN);
    doc.setFontSize(9);
    doc.text(new Date().toLocaleDateString("es-MX"), width - MARGIN, MARGIN, { align: "right" });
    const summary: string[] = doc.splitTextToSize(pdfText(alone?.summary ?? file.summary), width - MARGIN * 2);
    doc.text(summary, MARGIN, MARGIN + 18);

    let y = await addCharts(doc, file.charts, MARGIN + 18 + summary.length * 12);

    for (const [index, table] of file.tables.entries()) {
        // Las tablas empiezan en página nueva después de las gráficas.
        if (index === 0 && file.charts.length > 0) {
            doc.addPage();
            y = MARGIN;
        }
        if (!alone) {
            if (y > height - MARGIN * 3) {
                doc.addPage();
                y = MARGIN;
            }
            doc.setFontSize(11);
            doc.text(pdfText(table.title), MARGIN, y + 8);
            y += 18;
        }
        autoTable(doc, {
            head: [table.columns.map(pdfText)],
            body: table.rows.map((row) => row.map(pdfText)),
            startY: y,
            margin: MARGIN,
            styles: { fontSize: 8, cellPadding: 4 },
            headStyles: { fillColor: HEADER_RGB },
        });
        y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
    }

    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFontSize(8);
        doc.text(`Página ${page} de ${pages}`, width - MARGIN, height - 18, { align: "right" });
    }

    return doc.output("blob");
}

async function build(file: PlannedFile): Promise<Blob> {
    if (file.format === "csv") return new Blob([toCsv(file.tables[0])], { type: "text/csv;charset=utf-8" });
    if (file.format === "xlsx") return xlsxBlob(file.tables);
    if (file.format === "png") return imageBlob(drawChart(file.charts[0], file.summary), "image/png");
    return pdfBlob(file);
}

// Entrega el archivo a las descargas del navegador.
function download(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    // Se libera después, cuando el navegador ya tomó el archivo.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Implementación de IExportRepo.
export class FileExportRepo implements IExportRepo {
    async save(files: PlannedFile[]): Promise<void> {
        // Primero se generan todos: si uno falla, no se descarga ninguno.
        const ready: [Blob, string][] = [];
        for (const file of files) ready.push([await build(file), file.fileName]);

        for (const [index, [blob, fileName]] of ready.entries()) {
            // Una pausa entre descargas, para que el navegador no descarte ninguna.
            if (index > 0) await new Promise((resolve) => setTimeout(resolve, 200));
            download(blob, fileName);
        }
    }
}
