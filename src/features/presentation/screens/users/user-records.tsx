// UC-202: actividades de un tipo o antropometría de una persona: periodo,
// gráficas, cambios entre fechas, estadísticas avanzadas y listado. Solo lectura.
// Usa el selector de periodo, la rejilla de gráficas y el listado compartidos.
import { useState, type ReactNode } from "react";
import { entryVariables } from "../../../../core/application/usecases/statistics/chiVariables";
import {
    entriesIn, measureValues, type Dataset, type Entry,
} from "../../../../core/application/usecases/users/personData";
import {
    dayNumber, periodChoices, periodKey, shiftPeriod, type ViewMode,
} from "../../../../core/application/usecases/users/userPeriods";
import { numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import { AdvancedStatistics } from "../../shared/components/advanced-statistics";
import { Card } from "../../shared/components/card";
import { ChartGrid } from "../../shared/components/chart-grid";
import { DataTable } from "../../shared/components/data-table";
import { DonutChart, type DonutDatum } from "../../shared/components/donut-chart";
import { MessageCard } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { ListCard } from "../../shared/components/list-card";
import { PeriodPicker } from "../../shared/components/period-picker";
import { SelectField } from "../../shared/components/select-field";
import { SortFields } from "../../shared/components/sort-fields";
import { StatChart } from "../../shared/components/stat-chart";
import { StatTile } from "../../shared/components/stat-tile";
import { StatisticsTable } from "../../shared/components/statistics-table";
import { TileGrid } from "../../shared/components/tile-grid";
import { paginate } from "../../shared/helpers/pagination";
import type { Plot } from "../anthropometrics/anthro-plots";
import { correlationPlot, histogramPlot, regressionPlot, seriesPlot, type PlotContext } from "./user-plots";
import { firstToLast, periodSummary, STATISTIC_KINDS, statisticsTable, type StatisticKind } from "./user-tables";

type ChartKind = "all" | "line" | "bar" | "histogram" | "correlation" | "regression" | "donut";

const CHARTS: { value: ChartKind; label: string }[] = [
    { value: "all", label: "Todas" },
    { value: "line", label: "Lineal" },
    { value: "bar", label: "Barras" },
    { value: "histogram", label: "Histograma" },
    { value: "correlation", label: "Correlación" },
    { value: "regression", label: "Regresión lineal" },
    { value: "donut", label: "Dona" },
];

export interface RecordsViewProps {
    dataset: Dataset;
    mode: ViewMode;
    // true = antropometría.
    anthro: boolean;
    // Atributos que van en los recuadros.
    tiles: string[];
    // Atributo elegido al abrir y el primero con el que se compara.
    initial: string;
    compare: string;
    // Mensaje cuando la persona no tiene ningún dato.
    emptyText: string;
    // La dona depende de la sección: recibe los datos de la vista.
    donut: (entries: Entry[], attribute: number, period: number | null) => { title: string; data: DonutDatum[] };
    // UC-602: avisa el periodo elegido, para exportar el mismo.
    onPeriod?: (key: number) => void;
}

export function UserRecords({
    dataset, mode, anthro, tiles, initial, compare, emptyText, donut, onPeriod,
}: RecordsViewProps) {
    const position = (id: string) => Math.max(0, dataset.measures.findIndex((measure) => measure.id === id));

    // Periodo elegido para un modo; al cambiar de modo se vuelve al más reciente.
    const [chosen, setChosen] = useState<{ mode: ViewMode; key: number } | null>(null);
    const [chart, setChart] = useState<ChartKind>("all");
    const [attribute, setAttribute] = useState(() => position(initial));
    const [compared, setCompared] = useState(() => position(compare));
    const [kind, setKind] = useState<StatisticKind>("central");
    const [sortKey, setSortKey] = useState("registeredAt");
    const [order, setOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);

    if (dataset.entries.length === 0) {
        return <MessageCard>{emptyText}</MessageCard>;
    }

    const nouns: [string, string] = anthro ? ["registro", "registros"] : ["actividad", "actividades"];
    const now = new Date();
    const today = dayNumber(now.getFullYear(), now.getMonth(), now.getDate());

    // Periodos disponibles y el elegido (por defecto, el último con datos).
    const choices = mode === "each" ? [] : periodChoices(dataset.entries.map((entry) => entry.day), today, mode);
    const latest = mode === "each" ? 0 : periodKey(dataset.entries[dataset.entries.length - 1].day, mode);
    const period = chosen?.mode === mode ? chosen.key : latest;
    const choose = (key: number) => {
        setChosen({ mode, key });
        setPage(1);
        onPeriod?.(key);
    };

    const entries = mode === "each" ? dataset.entries : entriesIn(dataset.entries, mode, period);
    const previous = mode === "each" ? [] : entriesIn(dataset.entries, mode, shiftPeriod(period, mode, -1));
    const count = (total: number) => `${total} ${total === 1 ? nouns[0] : nouns[1]}`;

    const periodPicker = mode !== "each" && (
        <PeriodPicker mode={mode} value={period} choices={choices} onChange={choose} summary={count(entries.length)} />
    );

    if (entries.length === 0) {
        return (
            <>
                {periodPicker}
                <MessageCard>No hay {nouns[1]} en el periodo elegido.</MessageCard>
            </>
        );
    }

    const { measures } = dataset;
    const measure = measures[attribute];
    // Nunca se compara un atributo consigo mismo.
    const other = compared !== attribute ? compared : attribute === 0 ? 1 : 0;
    const context: PlotContext = {
        dataset, entries, mode, period, attribute, other, noun: anthro ? "Registro" : "Actividad",
    };

    const plots: [Exclude<ChartKind, "all">, Plot | null][] = [
        ["line", seriesPlot(context, "line")],
        ["bar", seriesPlot(context, "bar")],
        ["histogram", histogramPlot(context)],
        ["correlation", correlationPlot(context)],
        ["regression", regressionPlot(context)],
    ];
    const pie = donut(entries, attribute, mode === "each" ? null : period);

    const options = measures.map((item, index) => ({ value: String(index), label: item.label }));

    // Listado: lo más reciente primero, salvo que se pida otro orden.
    const column = dataset.columns.find((item) => item.id === sortKey) ? sortKey : "registeredAt";
    const direction = order === "asc" ? 1 : -1;
    const sorted = [...entries].sort((a, b) => {
        const x = a.cells[column].sort;
        const y = b.cells[column].sort;
        // Lo que no tiene dato queda al final en ambos sentidos.
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        if (typeof x === "number" && typeof y === "number") return (x - y) * direction;
        return String(x).localeCompare(String(y), "es") * direction;
    });
    const { pages, current, rows } = paginate(sorted, page);

    return (
        <>
            {periodPicker}

            <TileGrid raised>
                {tiles.map((id) => {
                    const index = measures.findIndex((item) => item.id === id);
                    if (index < 0) return null;
                    const item = measures[index];
                    const values = measureValues(entries, index);
                    // En un periodo, lo que se puede sumar se muestra como total.
                    const total = mode !== "each" && item.additive;
                    const value = total
                        ? (values.length ? values.reduce((sum, v) => sum + v, 0) : null)
                        : numericStatistics(values).mean;
                    return (
                        <StatTile key={id} label={`${item.label}: ${total ? "total" : "media"}`}
                            value={item.format(value)}
                            detail={value == null ? "sin datos" : item.unit || (item.id === "steps" ? "pasos" : "")} />
                    );
                })}
            </TileGrid>

            <Card>
                <h2>Gráficas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={CHARTS}
                        onChange={(e) => setChart(e.target.value as ChartKind)} />
                    <SelectField label="Atributo" value={String(attribute)} options={options}
                        onChange={(e) => setAttribute(Number(e.target.value))} />
                    <SelectField label="Comparar con (correlación)" value={String(other)}
                        options={options.filter((option) => option.value !== String(attribute))}
                        onChange={(e) => setCompared(Number(e.target.value))} />
                </FieldGrid>
                <ChartGrid kind={chart} options={CHARTS} charts={[
                    ...plots.map(([value, plot]): [Exclude<ChartKind, "all">, ReactNode] =>
                        [value, plot && <StatChart {...plot} />]),
                    ["donut", <DonutChart title={pie.title} data={pie.data} />],
                ]} />
                {measure.range && (
                    <p className="list-count">
                        La franja verde es el rango normal: {measure.range.min} a {measure.range.max} {measure.unit}.
                    </p>
                )}
            </Card>

            <Card>
                <StatisticsTable table={mode === "each"
                    ? firstToLast(dataset, entries, anthro)
                    : periodSummary(dataset, entries, previous)} />
            </Card>

            <Card>
                <h2>Estadísticas avanzadas</h2>
                <AdvancedStatistics
                    selector={<SelectField label="Tipo de estadística" value={kind} options={STATISTIC_KINDS}
                        onChange={(e) => setKind(e.target.value as StatisticKind)} />}
                    table={kind === "chi" ? null : statisticsTable(kind, dataset, entries, mode)}
                    records={entries} variables={entryVariables(dataset)}
                    initial={anthro ? ["range-bmi", "level-weight"] : ["level-durationMs", "level-avgPace"]}
                    counted={anthro ? "Registros" : "Actividades"}
                    warning="Son datos de una sola persona: el resultado solo sirve como orientación." />
            </Card>

            <ListCard title={anthro ? "Registros antropométricos" : "Listado de actividades"} page={current}
                pages={pages} onPage={setPage}
                controls={(
                    <SortFields options={dataset.columns.map((item) => ({ value: item.id, label: item.label }))}
                        sortKey={column} order={order}
                        onSortKey={(next) => { setSortKey(next); setPage(1); }}
                        onOrder={(next) => { setOrder(next); setPage(1); }} />
                )}
                footer={count(sorted.length)}>
                <DataTable rows={rows}
                    // Puede haber dos datos a la misma hora.
                    rowKey={(entry, index) => `${entry.time}-${index}`}
                    columns={dataset.columns.map((item) => ({
                        id: item.id, header: item.label, cell: (entry: Entry) => entry.cells[item.id].text,
                    }))} />
            </ListCard>
        </>
    );
}
