// Gráfica de ejes en SVG (sin dependencias), con el estilo de la app:
// rejilla punteada, barras con borde, línea con degradado y puntos.
// Responsiva: se dibuja al ancho real de su caja, así las letras no se achican
// en el celular ni se agrandan en pantallas anchas. Si las marcas del eje X no
// caben, se muestran salteadas.
import { useId } from "react";
import { useElementWidth } from "../../hooks/size-states";
import { ChartFigure } from "./chart-figure";
import "./components.css";
import "./series.css";

export interface PlotPoint {
    x: number;
    y: number;
    title: string;
}

export interface PlotBar {
    from: number;
    to: number;
    y: number;
    title: string;
}

// UC-502: color fijo de un grupo comparado (estilos en series.css).
export type SeriesTone = "1" | "2" | "3";

// Cada gráfica se compone de una o varias capas.
export type PlotLayer = (
    | { kind: "bars"; data: PlotBar[] }
    | { kind: "line"; data: PlotPoint[] }
    | { kind: "points"; data: PlotPoint[] }
) & { tone?: SeriesTone };

interface StatChartProps {
    title: string;
    layers: PlotLayer[];
    xTicks: { x: number; label: string }[];
    xDomain: [number, number];
    xTitle: string;
    yTitle: string;
    /** false: el eje Y no empieza en cero (p. ej. edades en la gráfica de normalidad). */
    fromZero?: boolean;
    /** UC-302: el eje Y puede avanzar en decimales (p. ej. ICC). */
    decimals?: boolean;
    /** UC-302: franja horizontal entre dos valores (rango normal). */
    band?: [number, number];
}

// Márgenes para los ejes.
const LEFT = 48;
const RIGHT = 12;
const TOP = 10;
const BOTTOM = 46;
// Ancho antes de medir, el mínimo del dibujo y los límites de su alto.
const DEFAULT_WIDTH = 640;
const MIN_WIDTH = 260;
const MIN_HEIGHT = 230;
const MAX_HEIGHT = 340;
// Píxeles que ocupa cada letra de una marca y el aire entre marcas.
const LETTER = 6.5;
const TICK_GAP = 8;

// Paso redondo para el eje Y (1, 2, 5, 10, 20, 40, 50...).
function niceStep(raw: number, decimals: boolean): number {
    if (!(raw > 0)) return 1;
    const power = 10 ** Math.floor(Math.log10(decimals ? raw : Math.max(1, raw)));
    // Con decimales hay pasos intermedios para no dejar media gráfica vacía.
    const factors = decimals ? [1, 2, 2.5, 4, 5, 6, 8, 10] : [1, 2, 4, 5, 10];
    const factor = factors.find((value) => value * power >= raw) ?? 10;
    return decimals ? factor * power : Math.max(1, factor * power);
}

// Sin el ruido de los decimales (0.7000000000000001).
const tidy = (value: number) => Number(value.toPrecision(12));

export function StatChart({
    title, layers, xTicks, xDomain, xTitle, yTitle, fromZero = true, decimals = false, band,
}: StatChartProps) {
    const gradient = useId();
    const [box, measured] = useElementWidth<HTMLDivElement>();
    // Un punto del dibujo es un píxel de la pantalla.
    const width = measured > 0 ? Math.max(MIN_WIDTH, measured) : DEFAULT_WIDTH;
    const height = Math.round(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, width * 0.52)));
    // De cuántas en cuántas marcas del eje X se escriben para que no se encimen.
    const longest = Math.max(1, ...xTicks.map((tick) => tick.label.length));
    const every = Math.max(1, Math.ceil((xTicks.length * (longest * LETTER + TICK_GAP)) / (width - LEFT - RIGHT)));

    // Rango del eje Y según todas las capas, en cuatro tramos redondos.
    const ys = [...layers.flatMap((layer) => layer.data.map((item) => item.y)), ...(band ?? [])];
    const minimum = fromZero ? 0 : Math.min(...ys);
    const rough = niceStep((Math.max(...ys) - minimum) / 4, decimals);
    const lowest = tidy(Math.floor(minimum / rough) * rough);
    const step = niceStep((Math.max(...ys) - lowest) / 4, decimals);
    const highest = lowest + step * 4;

    // De valor a posición en el dibujo.
    const px = (x: number) => LEFT + ((x - xDomain[0]) / (xDomain[1] - xDomain[0] || 1)) * (width - LEFT - RIGHT);
    const py = (y: number) => height - BOTTOM - ((y - lowest) / (highest - lowest)) * (height - TOP - BOTTOM);

    return (
        <ChartFigure title={title}>
            <div className="plot-box" ref={box}>
                <svg className="plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
                    <defs>
                        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={LEFT} x2={width} y1="0" y2="0">
                            <stop offset="0" className="plot-stop-start" />
                            <stop offset="1" className="plot-stop-end" />
                        </linearGradient>
                    </defs>

                    {band && (
                        <rect className="plot-band" x={LEFT} width={width - LEFT - RIGHT}
                            y={py(band[1])} height={py(band[0]) - py(band[1])} />
                    )}

                    {/* Rejilla y valores del eje Y. */}
                    {Array.from({ length: 5 }, (_, index) => tidy(lowest + step * index)).map((value) => (
                        <g key={value}>
                            <line className="plot-grid" x1={LEFT} x2={width - RIGHT} y1={py(value)} y2={py(value)} />
                            <text x={LEFT - 6} y={py(value) + 4} textAnchor="end">{value}</text>
                        </g>
                    ))}

                    {/* Marcas y nombres de los ejes. */}
                    {xTicks.filter((_, index) => index % every === 0).map((tick) => (
                        <text key={tick.x} x={px(tick.x)} y={height - BOTTOM + 16} textAnchor="middle">{tick.label}</text>
                    ))}
                    <text x={(LEFT + width) / 2} y={height - 6} textAnchor="middle">{xTitle}</text>
                    <text transform={`translate(12 ${(height - BOTTOM) / 2}) rotate(-90)`} textAnchor="middle">{yTitle}</text>

                    {/* Datos. */}
                    {layers.map((layer, number) => {
                        // UC-502: con `tone`, la capa usa el color de su grupo.
                        const series = layer.tone ? ` series-${layer.tone}` : "";
                        if (layer.kind === "bars") {
                            return layer.data.map((bar) => (
                                <rect key={`${number}-${bar.from}`} className={`plot-bar${series}`} rx="4"
                                    x={px(bar.from) + 2} width={Math.max(2, px(bar.to) - px(bar.from) - 4)}
                                    y={py(bar.y)} height={Math.max(0, py(lowest) - py(bar.y))}>
                                    <title>{bar.title}</title>
                                </rect>
                            ));
                        }
                        if (layer.kind === "points") {
                            return layer.data.map((point, index) => (
                                <circle key={`${number}-${index}`} className={`plot-point${series}`} cx={px(point.x)} cy={py(point.y)} r="4">
                                    <title>{point.title}</title>
                                </circle>
                            ));
                        }
                        return (
                            <g key={number}>
                                <polyline className={`plot-line${series}`} stroke={`url(#${gradient})`}
                                    points={layer.data.map((point) => `${px(point.x)},${py(point.y)}`).join(" ")} />
                                {/* Zonas invisibles para ver el valor al pasar el cursor. */}
                                {layer.data.filter((point) => point.title !== "").map((point) => (
                                    <circle key={point.x} className="plot-hit" cx={px(point.x)} cy={py(point.y)} r="8">
                                        <title>{point.title}</title>
                                    </circle>
                                ))}
                            </g>
                        );
                    })}
                </svg>
            </div>
        </ChartFigure>
    );
}
