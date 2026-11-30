// UC-602: qué gráficas ofrece una sección y cuáles salen de lo elegido.
import type { ExportChart } from "../../../../core/models/chart";
import type { Plot } from "../anthropometrics/anthro-plots";

export interface ChartCatalog {
    types: { id: string; label: string }[];
    // Los datos que se pueden graficar en la sección.
    series: { id: string; label: string }[];
    // Los marcados al abrir.
    initialSeries: string[];
    // null = ese tipo no aplica a ese dato o no alcanzan los datos.
    build: (type: string, series: string) => ExportChart | null;
}

export const TYPE_LABELS = {
    line: "Lineal", bar: "Barras", histogram: "Histograma", correlation: "Correlación",
    regression: "Regresión lineal", donut: "Dona", normality: "Normalidad",
};

export const chartTypes = (...ids: (keyof typeof TYPE_LABELS)[]) => ids.map((id) => ({ id, label: TYPE_LABELS[id] }));

export const plotChart = (plot: Plot | null, note?: string): ExportChart | null =>
    plot && { kind: "plot", ...plot, note };

// Cada dato con cada tipo elegido. Las que no dependen del dato salen una vez.
export function buildCharts(
    catalog: ChartCatalog, types: ReadonlySet<string>, series: ReadonlySet<string>,
): ExportChart[] {
    const charts = new Map<string, ExportChart>();
    catalog.series.filter((item) => series.has(item.id)).forEach((item) => {
        catalog.types.filter((type) => types.has(type.id)).forEach((type) => {
            const chart = catalog.build(type.id, item.id);
            if (chart && !charts.has(chart.title)) charts.set(chart.title, chart);
        });
    });
    return [...charts.values()];
}

// Hay cálculos que arman todas las gráficas de un dato a la vez: se hacen una sola
// vez por dato, no una por cada tipo.
export function once<T>(compute: (key: string) => T): (key: string) => T {
    const done = new Map<string, T>();
    return (key) => {
        if (!done.has(key)) done.set(key, compute(key));
        return done.get(key)!;
    };
}
