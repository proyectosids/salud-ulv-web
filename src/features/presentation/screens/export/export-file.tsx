// UC-601: pasos 3 (archivo) y 4 (vista previa y descarga). Sirve para cualquier sección.
// UC-602: se puede descargar datos, gráficas o ambos, y las tablas pueden ser varias.
// Usa la tabla, los avisos y la rejilla de campos compartidos.
import { useState, type ReactNode } from "react";
import { ExportDataUseCase, planFiles } from "../../../../core/application/usecases/export/exportData-usecase";
import type { ExportChart } from "../../../../core/models/chart";
import type {
    ChartFormat, ExportBundle, ExportCell, ExportChoice, ExportFormat, ExportTable, ValueMode,
} from "../../../../core/models/export";
import { drawChart, svgUrl } from "../../../services/chart-svg";
import { FileExportRepo } from "../../../services/export-services";
import { useExport } from "../../hooks/export-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { DataTable } from "../../shared/components/data-table";
import { EmptyState } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { LinkButton } from "../../shared/components/link-button";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { ToggleChips } from "../../shared/components/toggle-chips";
import { buildCharts, type ChartCatalog } from "./chart-catalog";

const exportData = new ExportDataUseCase(new FileExportRepo());

// Filas, gráficas y nombres de archivo visibles en la vista previa.
const PREVIEW_ROWS = 8;
const PREVIEW_CHARTS = 6;
const PREVIEW_NAMES = 4;

type Content = "data" | "charts" | "both";

const CONTENTS: { value: Content; label: string }[] =
    [{ value: "data", label: "Datos" }, { value: "charts", label: "Gráficas" }, { value: "both", label: "Ambos" }];

const FORMATS: { value: ExportFormat; label: string }[] =
    [{ value: "csv", label: "CSV" }, { value: "xlsx", label: "XLSX" }, { value: "pdf", label: "PDF" }];

const CHART_FORMATS: { value: ChartFormat; label: string }[] =
    [{ value: "pdf", label: "PDF" }, { value: "png", label: "PNG" }];

const MODES: { value: ValueMode; label: string }[] =
    [{ value: "web", label: "Como se ven en la web" }, { value: "database", label: "Como en la base de datos" }];

interface ExportFileProps {
    // La sección arma sus tablas según cómo se quieran los valores.
    build: (mode: ValueMode) => Omit<ExportBundle, "charts">;
    // Gráficas de la sección y filtros que llevan escritos (si no son los de los datos).
    catalog: ChartCatalog;
    chartSummary?: string;
    // Opciones propias de las gráficas (comparar con, qué registros...).
    chartControls?: ReactNode;
    // Qué decir cuando no hay filas.
    emptyMessage: string;
    // false: las cifras solo existen como se ven en la web.
    databaseValues?: boolean;
}

function TablePreview({ table }: { table: ExportTable }) {
    return (
        <DataTable rows={table.rows.slice(0, PREVIEW_ROWS)} rowKey={(_, index) => index}
            columns={table.columns.map((column, index) => ({
                id: String(index), header: column, cell: (row: ExportCell[]) => row[index],
            }))} />
    );
}

// Las gráficas tal como quedarán en el archivo.
function ChartsPreview({ charts, summary }: { charts: ExportChart[]; summary: string }) {
    const [all, setAll] = useState(false);
    const shown = all ? charts : charts.slice(0, PREVIEW_CHARTS);

    return (
        <>
            <div className="export-charts">
                {shown.map((chart) => (
                    <img key={chart.title} src={svgUrl(drawChart(chart, summary).svg)} alt={chart.title} />
                ))}
            </div>
            <p className="list-count">
                Vista previa de {shown.length} de {charts.length} gráficas. El archivo las incluye todas.
            </p>
            {charts.length > PREVIEW_CHARTS && (
                <LinkButton onClick={() => setAll((value) => !value)}>
                    {all ? "Ver menos" : "Ver todas las gráficas"}
                </LinkButton>
            )}
        </>
    );
}

export function ExportFile({
    build, catalog, chartSummary, chartControls, emptyMessage, databaseValues = true,
}: ExportFileProps) {
    const [content, setContent] = useState<Content>("data");
    const [format, setFormat] = useState<ExportFormat>("xlsx");
    const [chartFormat, setChartFormat] = useState<ChartFormat>("pdf");
    const [mode, setMode] = useState<ValueMode>("web");
    // null = lo marcado al abrir (cambia con el tipo de actividad o la sección).
    const [chosenTypes, setTypes] = useState<ReadonlySet<string> | null>(null);
    const [chosenSeries, setSeries] = useState<ReadonlySet<string> | null>(null);

    const wantsData = content !== "charts";
    const wantsCharts = content !== "data";

    // Solo cuenta lo marcado que existe en el catálogo actual.
    const known = (chosen: ReadonlySet<string> | null, options: { id: string }[], initial: string[]) => {
        if (chosen == null) return new Set(initial);
        const found = options.filter((option) => chosen.has(option.id)).map((option) => option.id);
        return new Set(found.length === 0 && chosen.size > 0 ? initial : found);
    };
    const types = known(chosenTypes, catalog.types, catalog.types.map((type) => type.id));
    const series = known(chosenSeries, catalog.series, catalog.initialSeries);

    const data = build(mode);
    const charts = wantsCharts ? buildCharts(catalog, types, series) : [];
    const tables = wantsData ? data.tables.filter((table) => table.rows.length > 0 && table.columns.length > 0) : [];
    const drawnSummary = chartSummary ?? data.summary;
    // Si las gráficas llevan otros filtros, el archivo lo dice.
    const summary = !wantsData ? drawnSummary
        : wantsCharts && drawnSummary !== data.summary ? `${data.summary} · Gráficas: ${drawnSummary}` : data.summary;
    const bundle: ExportBundle = { ...data, summary, tables, charts };
    const choice: ExportChoice = { data: wantsData ? format : null, charts: wantsCharts ? chartFormat : null };

    const { status, fileNames, download } = useExport(exportData, bundle, choice);

    // Qué falta para poder descargar lo pedido.
    const missingData = wantsData && tables.length === 0 ? emptyMessage : null;
    const missingCharts = !wantsCharts || charts.length > 0 ? null
        : types.size === 0 || series.size === 0 ? "Elige al menos un tipo de gráfica y un dato a graficar."
        : "No hay datos a graficar con lo elegido.";
    const ready = !missingData && !missingCharts;
    const files = ready ? planFiles(bundle, choice, new Date()).map((file) => file.fileName) : [];
    const report = content === "both" && format === "pdf" && chartFormat === "pdf";

    const dataPreview = tables.map((table, index) => (
        <div key={index} className="export-table">
            {tables.length > 1 && <h4>{table.title}</h4>}
            <TablePreview table={table} />
            <p className="list-count">
                Vista previa de {Math.min(PREVIEW_ROWS, table.rows.length)} de {table.rows.length} filas.
                El archivo las incluye todas.
            </p>
        </div>
    ));
    const chartsPreview = charts.length > 0 && <ChartsPreview charts={charts} summary={drawnSummary} />;
    // El PDF se muestra como una hoja, con su título y filtros.
    const sheet = (title: string, children: ReactNode) => (
        <div className="export-sheet-frame">
            <div className="export-sheet">
                <h3>Salud ULV · {title}</h3>
                <p>{bundle.summary}</p>
                {children}
            </div>
        </div>
    );
    const alone = tables.length === 1 && charts.length === 0 ? tables[0] : null;

    return (
        <>
            <Card>
                <div className="export-step">
                    <h2>3. Archivo</h2>
                    <div className="export-option">
                        <span>Descargar</span>
                        <SegmentedControl label="Qué descargar" value={content} options={CONTENTS} onChange={setContent} />
                    </div>
                    {wantsData && (
                        <>
                            <div className="export-option">
                                <span>{wantsCharts ? "Datos en" : "Tipo"}</span>
                                <SegmentedControl label="Tipo de archivo de los datos" value={format} options={FORMATS}
                                    onChange={setFormat} />
                            </div>
                            {databaseValues && (
                                <div className="export-option">
                                    <span>Valores</span>
                                    <SegmentedControl label="Valores" value={mode} options={MODES} onChange={setMode} />
                                </div>
                            )}
                        </>
                    )}
                    {wantsCharts && (
                        <div className="export-option">
                            <span>{wantsData ? "Gráficas en" : "Tipo"}</span>
                            <SegmentedControl label="Tipo de archivo de las gráficas" value={chartFormat}
                                options={CHART_FORMATS} onChange={setChartFormat} />
                        </div>
                    )}
                </div>

                {wantsCharts && (
                    <div className="export-fields export-chart-options">
                        {chartControls && <FieldGrid>{chartControls}</FieldGrid>}
                        <ToggleChips title="Datos a graficar" options={catalog.series} selected={series}
                            onChange={setSeries} />
                        <ToggleChips title="Tipos de gráfica" options={catalog.types} selected={types}
                            onChange={setTypes} />
                    </div>
                )}

                {content === "both" && (
                    <p className="list-count">
                        {report ? "Se descargará un solo PDF con las gráficas y las tablas."
                            : "Los datos y las gráficas se descargan en archivos separados."}
                    </p>
                )}
            </Card>

            <Card>
                <div className="export-preview-header">
                    <div>
                        <h2>4. Vista previa</h2>
                        {files.slice(0, PREVIEW_NAMES).map((name) => <strong key={name} className="export-name">{name}</strong>)}
                        {files.length > PREVIEW_NAMES && <span>y {files.length - PREVIEW_NAMES} archivos más</span>}
                    </div>
                    <Button onClick={download} disabled={!ready || status === "working"}>
                        {status === "working" ? "Generando..." : "Descargar"}
                    </Button>
                </div>

                {files.length > 1 && (
                    <p className="list-count">
                        Son {files.length} archivos: si el navegador lo pide, permite las descargas múltiples.
                    </p>
                )}

                {/* Confirmación o error de la descarga. */}
                {status === "done" && (
                    <p className="export-done" role="status">
                        <strong>Descarga completada.</strong>{" "}
                        {fileNames.length === 1 ? `${fileNames[0]} se guardó en las descargas de tu navegador.`
                            : `${fileNames.length} archivos se enviaron a las descargas de tu navegador.`}
                    </p>
                )}
                {status === "error" && (
                    <div className="export-failed">
                        <AlertMessage message="No se pudo descargar el archivo. No se guardó ningún archivo." />
                        <Button onClick={download}>Reintentar</Button>
                    </div>
                )}

                {missingData && <EmptyState>{missingData}</EmptyState>}
                {missingCharts && <EmptyState>{missingCharts}</EmptyState>}

                {report ? (tables.length > 0 || charts.length > 0) && sheet(bundle.title, <>{chartsPreview}{dataPreview}</>)
                    : (
                        <>
                            {tables.length > 0 && (format === "pdf"
                                ? sheet(alone?.title ?? bundle.title, dataPreview) : dataPreview)}
                            {charts.length > 0 && (chartFormat === "pdf"
                                ? sheet(bundle.title, chartsPreview) : chartsPreview)}
                        </>
                    )}

                {(tables.length > 0 || charts.length > 0) && (
                    <p className="export-warning">
                        El archivo contiene datos personales. Guárdalo en un equipo seguro y compártelo solo con
                        personas autorizadas.
                    </p>
                )}
            </Card>
        </>
    );
}
