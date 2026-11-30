// Gráficas en una o varias columnas según el ancho. Antes estaba en
// screens/groups y la página de un usuario tenía su propia copia.
import type { ReactNode } from "react";
import { EmptyChart } from "./chart-figure";
import "./layout.css";

// Contenedor: con `single`, la única gráfica va centrada y contenida.
export function ChartLayout({ single = false, children }: { single?: boolean; children: ReactNode }) {
    return <div className={single ? "chart-layout is-single" : "chart-layout"}>{children}</div>;
}

interface ChartGridProps<K extends string> {
    // "all" o el tipo elegido.
    kind: K | "all";
    // Nombre de cada tipo, para el aviso de datos insuficientes.
    options: { value: K | "all"; label: string }[];
    // En el orden en que se muestran; null = datos insuficientes.
    charts: [K, ReactNode][];
}

// Todas las gráficas a la vez o solo la elegida.
export function ChartGrid<K extends string>({ kind, options, charts }: ChartGridProps<K>) {
    return (
        <ChartLayout single={kind !== "all"}>
            {charts.filter(([value]) => kind === "all" || kind === value).map(([value, chart]) => (
                <div key={value}>
                    {chart ?? <EmptyChart title={options.find((item) => item.value === value)!.label} />}
                </div>
            ))}
        </ChartLayout>
    );
}
