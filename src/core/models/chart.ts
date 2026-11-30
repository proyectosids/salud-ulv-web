// UC-602: descripción de una gráfica, sin dibujo ni React, para poder exportarla.
// Tiene la misma forma que lo que reciben StatChart, BarChart y DonutChart.
export type ChartTone = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "other" | "none";

// Color fijo de un grupo comparado.
export type ChartSeriesTone = "1" | "2" | "3";

export interface ChartPoint {
    x: number;
    y: number;
    title: string;
}

export interface ChartColumn {
    from: number;
    to: number;
    y: number;
    title: string;
}

export type ChartLayer = (
    | { kind: "bars"; data: ChartColumn[] }
    | { kind: "line"; data: ChartPoint[] }
    | { kind: "points"; data: ChartPoint[] }
) & { tone?: ChartSeriesTone };

export interface ChartSlice {
    key: string;
    label: string;
    count: number;
}

interface ChartExtra {
    title: string;
    // Texto bajo la gráfica (coeficientes, rango normal...).
    note?: string;
    // Leyenda de los grupos comparados.
    keys?: { label: string; tone: ChartSeriesTone }[];
}

export type ExportChart = ChartExtra & (
    // Gráfica de ejes: histograma, barras verticales, líneas y puntos.
    | {
        kind: "plot";
        layers: ChartLayer[];
        xTicks: { x: number; label: string }[];
        xDomain: [number, number];
        xTitle: string;
        yTitle: string;
        fromZero?: boolean;
        decimals?: boolean;
        band?: [number, number];
    }
    // Barras horizontales.
    | { kind: "bar"; data: (ChartSlice & { tone?: ChartSeriesTone })[] }
    | {
        kind: "donut";
        data: (ChartSlice & { tone: ChartTone })[];
        format?: (count: number) => string;
        center?: { value: string; caption: string };
    }
    // Una dona por grupo, juntas.
    | { kind: "donuts"; items: { title: string; data: (ChartSlice & { tone: ChartTone })[] }[] }
);
