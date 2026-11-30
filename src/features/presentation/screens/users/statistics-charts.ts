// UC-602: gráficas de las estadísticas de usuarios. Salieron de user-statistics.tsx
// y advanced-charts.tsx para que la exportación use las mismas.
import { countByGroup, OUTSIDE_KEY, UNASSIGNED_KEY } from "../../../../core/application/usecases/users/groupSummary";
import {
    frequencies, histogram, linearRegression, normalFrequency, normalityPoints, numericStatistics,
} from "../../../../core/application/usecases/users/userStatistics";
import type { Group } from "../../../../core/models/group";
import type { UserRecord } from "../../../../core/models/user-record";
import type { DonutDatum } from "../../shared/components/donut-chart";
import type { PlotLayer, StatChart } from "../../shared/components/stat-chart";

export type Attribute = "age" | "registrations";
export type ChartKind = "histogram" | "bar" | "line" | "normality" | "regression";
// Solo los tipos de gráfica que tienen sentido para cada atributo.
export const CHARTS: Record<Attribute, { value: ChartKind; label: string }[]> = {
    age: [
        { value: "histogram", label: "Histograma" },
        { value: "bar", label: "Barras" },
        { value: "line", label: "Lineal" },
        { value: "normality", label: "Normalidad" },
    ],
    registrations: [
        { value: "line", label: "Lineal" },
        { value: "bar", label: "Barras" },
        { value: "regression", label: "Regresión" },
    ],
};

// Colores disponibles para la dona.
const SLOTS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

// La dona da color a 8 grupos (máximo de la paleta) y junta el resto. Se eligen
// con TODOS los usuarios, así cada grupo conserva su color al filtrar.
export function donutData(users: UserRecord[], allUsers: UserRecord[], groups: Group[], groupID: number | null): DonutDatum[] {
    // Cuenta con los filtros y elige los grupos con color usando todos los usuarios.
    const counts = countByGroup(users, groups, groupID);
    const top = countByGroup(allUsers, groups, groupID)
        .filter((item) => item.key !== UNASSIGNED_KEY && item.key !== OUTSIDE_KEY)
        .sort((a, b) => b.count - a.count)
        .slice(0, SLOTS.length)
        .map((item) => item.key);
    const find = (key: string) => counts.find((item) => item.key === key);

    const data: DonutDatum[] = top.flatMap((key, index) => {
        const item = find(key);
        // Un grupo sin usuarios con los filtros no ocupa la leyenda.
        return item && item.count > 0 ? [{ ...item, tone: SLOTS[index] }] : [];
    });

    // Si solo sobra un grupo, se muestra con su nombre en lugar de "Otros".
    const rest = counts.filter((item) => item.count > 0 && !top.includes(item.key) && item.key !== UNASSIGNED_KEY);
    if (rest.length === 1) {
        data.push({ ...rest[0], tone: "other" });
    } else if (rest.length > 1) {
        const count = rest.reduce((sum, item) => sum + item.count, 0);
        data.push({ key: "resto", label: `Otros (${rest.length} grupos)`, count, tone: "other" });
    }

    // "Sin grupo" va al final, en gris.
    const unassigned = find(UNASSIGNED_KEY);
    if (unassigned) data.push({ ...unassigned, tone: "none" });

    return data;
}

// Unas pocas marcas repartidas en el eje X, para que no se encimen.
const spaced = <T,>(items: T[], maximum = 10) =>
    items.filter((_, index) => index % Math.ceil(items.length / maximum || 1) === 0);

type Plot = Omit<Parameters<typeof StatChart>[0], "title">;

// Tramo de la recta y = intercept + slope·x que queda entre x1 y x2 y no baja de
// yMin ni pasa de yMax. Se recorta en x, así la pendiente no cambia.
function straightLine(intercept: number, slope: number, [x1, x2]: [number, number], yMin: number, yMax: number) {
    let from = x1;
    let to = x2;
    if (slope !== 0) {
        const [low, high] = [(yMin - intercept) / slope, (yMax - intercept) / slope].sort((a, b) => a - b);
        from = Math.max(from, low);
        to = Math.min(to, high);
    }
    return [from, to].map((x) => ({ x, y: intercept + slope * x, title: "" }));
}

// Edad: cómo se reparten las edades de los usuarios.
export function agePlot(ages: number[], kind: ChartKind): Plot | null {
    if (ages.length < 3) return null;
    const stats = numericStatistics(ages);
    const mean = stats.mean!;
    const deviation = stats.deviation!;

    if (kind === "normality") {
        if (deviation === 0) return null;
        const points = normalityPoints(ages);
        const limit = Math.ceil(Math.max(...points.map((point) => Math.abs(point.x))));
        return {
            layers: [
                // Recta de referencia: dónde caerían si fueran una normal exacta.
                { kind: "line", data: straightLine(mean, deviation, [-limit, limit], Math.min(...ages), Math.max(...ages)) },
                { kind: "points", data: points.map((point) => ({ ...point, title: `${point.y} años` })) },
            ],
            xDomain: [-limit, limit],
            xTicks: Array.from({ length: limit * 2 + 1 }, (_, index) => ({ x: index - limit, label: String(index - limit) })),
            xTitle: "Cuantiles teóricos",
            yTitle: "Edad (años)",
            fromZero: false,
        };
    }

    if (kind === "histogram") {
        const bins = histogram(ages);
        const width = bins[0].to - bins[0].from;
        const domain: [number, number] = [bins[0].from, bins[bins.length - 1].to];
        const layers: PlotLayer[] = [{
            kind: "bars",
            data: bins.map((bin) => ({
                from: bin.from, to: bin.to, y: bin.count,
                title: `${bin.from} a ${bin.to - 1} años: ${bin.count} usuarios`,
            })),
        }];
        // Curva normal sobre el histograma, como en la app.
        if (deviation > 0) {
            layers.push({
                kind: "line",
                data: Array.from({ length: 61 }, (_, index) => {
                    const x = domain[0] + ((domain[1] - domain[0]) * index) / 60;
                    return { x, y: normalFrequency(x, mean, deviation, ages.length, width), title: "" };
                }),
            });
        }
        return {
            layers,
            xDomain: domain,
            xTicks: spaced(bins.map((bin) => ({ x: bin.from, label: String(bin.from) }))),
            xTitle: "Edad (años)",
            yTitle: "Usuarios",
        };
    }

    // Barras o línea: usuarios que tienen cada edad.
    const counts = frequencies(ages);
    const title = (x: number, y: number) => `${x} años: ${y} usuarios`;
    return {
        layers: kind === "bar"
            ? [{ kind: "bars", data: counts.map(({ x, y }) => ({ from: x - 0.5, to: x + 0.5, y, title: title(x, y) })) }]
            : [{ kind: "line", data: counts.map(({ x, y }) => ({ x, y, title: title(x, y) })) }],
        xDomain: [counts[0].x - 0.5, counts[counts.length - 1].x + 0.5],
        xTicks: spaced(counts.map(({ x }) => ({ x, label: String(x) }))),
        xTitle: "Edad (años)",
        yTitle: "Usuarios",
    };
}

// Registros: cuentas nuevas por mes.
export function registrationsPlot(months: { label: string; count: number }[], kind: ChartKind): Plot | null {
    if (months.length < 2) return null;
    const points = months.map((month, index) => ({
        x: index, y: month.count, title: `${month.label}: ${month.count} registros`,
    }));
    const line = linearRegression(points);

    let layers: PlotLayer[] = [{ kind: "line", data: points }];
    if (kind === "bar") {
        layers = [{ kind: "bars", data: points.map((p) => ({ from: p.x - 0.5, to: p.x + 0.5, y: p.y, title: p.title })) }];
    } else if (kind === "regression" && line) {
        // Puntos reales y recta de tendencia.
        layers = [
            { kind: "line", data: straightLine(line.intercept, line.slope, [0, months.length - 1], 0, Math.max(...points.map((p) => p.y))) },
            { kind: "points", data: points },
        ];
    }

    return {
        layers,
        xDomain: [-0.5, months.length - 0.5],
        xTicks: spaced(months.map((month, x) => ({ x, label: month.label })), 8),
        xTitle: "Mes",
        yTitle: "Registros",
    };
}
