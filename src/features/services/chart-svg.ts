// UC-602: dibuja una gráfica como SVG autónomo, con su título y filtros, para la
// vista previa, el PNG y el PDF. Usa los colores del tema claro: los archivos no
// cambian con el tema del sistema.
import type { ChartTone, ExportChart } from "../../core/models/chart";

export interface DrawnChart {
    svg: string;
    width: number;
    height: number;
}

// Los mismos valores que theme.css en tema claro.
const COLORS = {
    surface: "#ffffff", text: "#1a1a1a", muted: "#4e4e4e", grid: "#d4d4d4",
    bar: "#115566", stroke: "#56992f", fill: "#e4ec81", accent: "#115566", band: "#008300",
};
const TONES: Record<ChartTone, string> = {
    "1": "#2a78d6", "2": "#eb6834", "3": "#1baf7a", "4": "#eda100", "5": "#e87ba4", "6": "#008300",
    "7": "#6250d6", "8": "#e34948", other: "#6b6b6b", none: "#c4c4c4",
};
const FONT = "Commissioner, Helvetica, Arial, sans-serif";

const WIDTH = 720;
const MARGIN = 24;
const INNER = WIDTH - MARGIN * 2;

const escape = (value: string) => value
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const fixed = (value: number) => Number(value.toFixed(2));

function text(
    x: number, y: number, value: string,
    { size = 12, color = COLORS.muted, anchor = "start", bold = false, extra = "" } = {},
) {
    return `<text x="${fixed(x)}" y="${fixed(y)}" font-size="${size}" fill="${color}" text-anchor="${anchor}"`
        + `${bold ? ' font-weight="700"' : ""}${extra}>${escape(value)}</text>`;
}

// Parte un texto largo en renglones (el SVG no lo hace solo).
export function wrap(value: string, size: number, width: number): string[] {
    const maximum = Math.max(10, Math.floor(width / (size * 0.55)));
    return value.split(" ").reduce<string[]>((lines, word) => {
        const last = lines[lines.length - 1];
        if (last != null && `${last} ${word}`.length <= maximum) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
        return lines;
    }, []);
}

const cut = (value: string, maximum: number) =>
    value.length > maximum ? `${value.slice(0, maximum - 1)}…` : value;

// Paso redondo para el eje Y: igual que en StatChart.
function niceStep(raw: number, decimals: boolean): number {
    if (!(raw > 0)) return 1;
    const power = 10 ** Math.floor(Math.log10(decimals ? raw : Math.max(1, raw)));
    const factors = decimals ? [1, 2, 2.5, 4, 5, 6, 8, 10] : [1, 2, 4, 5, 10];
    const factor = factors.find((value) => value * power >= raw) ?? 10;
    return decimals ? factor * power : Math.max(1, factor * power);
}

const tidy = (value: number) => Number(value.toPrecision(12));

type Body = { content: string; height: number };

function plotBody(chart: Extract<ExportChart, { kind: "plot" }>): Body {
    const { layers, xTicks, xDomain, xTitle, yTitle, fromZero = true, decimals = false, band } = chart;
    const [left, right, top, bottom, height] = [56, 12, 10, 46, 360];

    const ys = [...layers.flatMap((layer) => layer.data.map((item) => item.y)), ...(band ?? [])];
    const minimum = fromZero ? 0 : Math.min(...ys);
    const rough = niceStep((Math.max(...ys) - minimum) / 4, decimals);
    const lowest = tidy(Math.floor(minimum / rough) * rough);
    const step = niceStep((Math.max(...ys) - lowest) / 4, decimals);
    const highest = lowest + step * 4;

    const px = (x: number) => fixed(left + ((x - xDomain[0]) / (xDomain[1] - xDomain[0] || 1)) * (INNER - left - right));
    const py = (y: number) => fixed(height - bottom - ((y - lowest) / (highest - lowest)) * (height - top - bottom));

    const parts: string[] = [
        `<defs><linearGradient id="line" gradientUnits="userSpaceOnUse" x1="${left}" x2="${INNER}" y1="0" y2="0">`
        + `<stop offset="0" stop-color="${COLORS.stroke}"/><stop offset="1" stop-color="${COLORS.accent}"/></linearGradient></defs>`,
    ];
    if (band) {
        parts.push(`<rect x="${left}" width="${INNER - left - right}" y="${py(band[1])}"`
            + ` height="${fixed(py(band[0]) - py(band[1]))}" fill="${COLORS.band}" fill-opacity="0.14"/>`);
    }
    for (let index = 0; index < 5; index++) {
        const value = tidy(lowest + step * index);
        parts.push(`<line x1="${left}" x2="${INNER - right}" y1="${py(value)}" y2="${py(value)}" stroke="${COLORS.grid}"`
            + ` stroke-dasharray="4 4"/>`, text(left - 6, py(value) + 4, String(value), { anchor: "end", size: 11 }));
    }
    xTicks.forEach((tick) => parts.push(
        text(px(tick.x), height - bottom + 16, tick.label, { anchor: "middle", size: 11 })));
    parts.push(
        text((left + INNER) / 2, height - 6, xTitle, { anchor: "middle", size: 11 }),
        text(0, 0, cut(yTitle, 48), {
            anchor: "middle", size: 11, extra: ` transform="translate(12 ${(height - bottom) / 2}) rotate(-90)"`,
        }),
    );

    layers.forEach((layer) => {
        const series = layer.tone ? TONES[layer.tone] : null;
        if (layer.kind === "bars") {
            layer.data.forEach((bar) => parts.push(
                `<rect x="${fixed(px(bar.from) + 2)}" width="${fixed(Math.max(2, px(bar.to) - px(bar.from) - 4))}"`
                + ` y="${py(bar.y)}" height="${fixed(Math.max(0, py(lowest) - py(bar.y)))}" rx="4"`
                + (series ? ` fill="${series}" stroke="${series}" stroke-width="1"/>`
                    : ` fill="${COLORS.fill}" fill-opacity="0.35" stroke="${COLORS.stroke}" stroke-width="2"/>`)));
        } else if (layer.kind === "points") {
            layer.data.forEach((point) => parts.push(`<circle cx="${px(point.x)}" cy="${py(point.y)}" r="4"`
                + (series ? ` fill="${series}" stroke="${COLORS.surface}"/>`
                    : ` fill="${COLORS.fill}" stroke="${COLORS.stroke}" stroke-width="1.5"/>`)));
        } else {
            parts.push(`<polyline points="${layer.data.map((point) => `${px(point.x)},${py(point.y)}`).join(" ")}"`
                + ` fill="none" stroke="${series ?? "url(#line)"}" stroke-width="3" stroke-linecap="round"`
                + ` stroke-linejoin="round"/>`);
        }
    });

    return { content: parts.join(""), height };
}

function barBody(chart: Extract<ExportChart, { kind: "bar" }>): Body {
    const row = 26;
    const label = 240;
    const value = 60;
    const track = INNER - label - value - 16;
    const max = Math.max(1, ...chart.data.map((item) => item.count));

    const content = chart.data.map((item, index) => {
        const y = index * row;
        const width = fixed((item.count / max) * track);
        return text(0, y + 15, cut(item.label, 38), { size: 12 })
            + `<rect x="${label + 8}" y="${y + 3}" width="${width}" height="16" rx="4"`
            + ` fill="${item.tone ? TONES[item.tone] : COLORS.bar}"/>`
            + text(INNER, y + 15, String(item.count), { anchor: "end", bold: true, color: COLORS.text });
    }).join("");

    return { content, height: Math.max(row, chart.data.length * row) };
}

// Dona y su leyenda (color, nombre, cantidad y porcentaje) dentro de `width`.
function donut(
    data: (ExportChart & { kind: "donut" })["data"], width: number,
    format: (count: number) => string, center?: { value: string; caption: string },
): Body {
    const stacked = width < 400;
    const size = stacked ? Math.min(180, width) : 220;
    const total = data.reduce((sum, item) => sum + item.count, 0);
    const percentage = (count: number) => (total === 0 ? 0 : Math.round((count * 100) / total));
    const visible = data.filter((item) => item.count > 0);
    const length = 2 * Math.PI * 40;

    const slices = visible.map((item, index) => {
        const before = visible.slice(0, index).reduce((sum, other) => sum + other.count, 0);
        const part = (item.count / total) * length;
        const gap = visible.length > 1 ? 1.2 : 0;
        return `<circle cx="50" cy="50" r="40" fill="none" stroke="${TONES[item.tone]}" stroke-width="16"`
            + ` stroke-dasharray="${fixed(Math.max(part - gap, 0.5))} ${fixed(length)}"`
            + ` stroke-dashoffset="${fixed(-(before / total) * length)}" transform="rotate(-90 50 50)"/>`;
    }).join("");

    const middle = center
        ? text(50, 50, center.value, { anchor: "middle", size: 13, bold: true, color: COLORS.text })
            + text(50, 61, center.caption, { anchor: "middle", size: 8 })
        : text(50, 56, format(total), { anchor: "middle", size: 18, bold: true, color: COLORS.text });

    const legendX = stacked ? 0 : size + 24;
    const legendY = stacked ? size + 12 : Math.max(0, (size - data.length * 22) / 2);
    const legendWidth = width - legendX;
    const legend = data.map((item, index) => {
        const y = legendY + index * 22;
        const figure = `${format(item.count)} · ${percentage(item.count)}%`;
        return `<circle cx="${legendX + 6}" cy="${y + 9}" r="6" fill="${TONES[item.tone]}"/>`
            + text(legendX + 18, y + 13, cut(item.label, Math.floor((legendWidth - 20 - figure.length * 7) / 6.4)))
            + text(width, y + 13, figure, { anchor: "end", color: COLORS.text });
    }).join("");

    const offset = stacked ? (width - size) / 2 : 0;
    return {
        content: `<svg x="${fixed(offset)}" y="0" width="${size}" height="${size}" viewBox="0 0 100 100">${slices}${middle}</svg>${legend}`,
        height: Math.max(size, legendY + data.length * 22),
    };
}

// Varias donas, una por grupo, en columnas.
function donutsBody(chart: Extract<ExportChart, { kind: "donuts" }>): Body {
    const columns = Math.max(1, Math.min(3, chart.items.length));
    const gap = 20;
    const width = (INNER - gap * (columns - 1)) / columns;
    const drawn = chart.items.map((item) => ({ item, body: donut(item.data, width, String) }));
    const content = drawn.map(({ item, body }, index) =>
        `<g transform="translate(${fixed(index * (width + gap))} 0)">`
        + text(width / 2, 14, cut(item.title, Math.floor(width / 7)), { anchor: "middle", bold: true, color: COLORS.text })
        + `<g transform="translate(0 26)">${body.content}</g></g>`).join("");

    return { content, height: 26 + Math.max(0, ...drawn.map(({ body }) => body.height)) };
}

const bodyOf = (chart: ExportChart): Body => {
    if (chart.kind === "plot") return plotBody(chart);
    if (chart.kind === "bar") return barBody(chart);
    if (chart.kind === "donuts") return donutsBody(chart);
    return donut(chart.data, INNER, chart.format ?? String, chart.center);
};

// La gráfica completa: título, filtros, leyenda de grupos, dibujo y nota.
export function drawChart(chart: ExportChart, summary: string): DrawnChart {
    const parts: string[] = [];
    let y = MARGIN;
    const lines = (value: string, size: number, options: Parameters<typeof text>[3]) => {
        wrap(value, size, INNER).forEach((line) => {
            parts.push(text(MARGIN, y + size, line, { size, ...options }));
            y += size * 1.45;
        });
    };

    lines(chart.title, 16, { bold: true, color: COLORS.text });
    if (summary) lines(summary, 11, {});
    if (chart.keys) {
        y += 4;
        let x = MARGIN;
        chart.keys.forEach((key) => {
            const label = cut(key.label, 34);
            const width = 24 + label.length * 6.8;
            if (x + width > WIDTH - MARGIN) {
                x = MARGIN;
                y += 18;
            }
            parts.push(`<circle cx="${fixed(x + 6)}" cy="${fixed(y + 6)}" r="6" fill="${TONES[key.tone]}"/>`,
                text(x + 16, y + 10, label, { color: COLORS.text }));
            x += width;
        });
        y += 18;
    }
    y += 12;

    const body = bodyOf(chart);
    parts.push(`<g transform="translate(${MARGIN} ${fixed(y)})">${body.content}</g>`);
    y += body.height;

    if (chart.note) {
        y += 10;
        lines(chart.note, 11, {});
    }

    const height = Math.ceil(y + MARGIN);
    return {
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}"`
            + ` font-family="${escape(FONT)}"><rect width="100%" height="100%" fill="${COLORS.surface}"/>${parts.join("")}</svg>`,
        width: WIDTH,
        height,
    };
}

// Dirección para mostrar el SVG como imagen.
export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

