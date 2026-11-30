// UC-202 (ejercicios): arma lo que dibuja StatChart, como en Antropometría.
import {
    attributeLabel, CATEGORIES, monthlyMeans, pairs, valuesOf, type CategoryID, type StatAttribute,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { decimalHistogram, pearson } from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import { linearRegression, normalFrequency, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { ActivityRecord } from "../../../../core/models/activity-record";
import type { DonutDatum } from "../../shared/components/donut-chart";
import type { PlotLayer } from "../../shared/components/stat-chart";
import { decimal, fitted, spaced, ticks, type Plot } from "../anthropometrics/anthro-plots";

export function histogramPlot(records: ActivityRecord[], attribute: StatAttribute): Plot | null {
    const values = valuesOf(records, attribute);
    if (values.length < 3) return null;
    const bins = decimalHistogram(values);
    const domain: [number, number] = [bins[0].from, bins[bins.length - 1].to];
    const { mean, deviation } = numericStatistics(values);

    const layers: PlotLayer[] = [{
        kind: "bars",
        data: bins.map((bin) => ({
            from: bin.from, to: bin.to, y: bin.count,
            title: `De ${decimal(bin.from)} a menos de ${decimal(bin.to)}: ${bin.count} actividades`,
        })),
    }];
    // Curva normal sobre el histograma.
    if (mean != null && deviation != null && deviation > 0) {
        const width = bins[0].to - bins[0].from;
        layers.push({
            kind: "line",
            data: Array.from({ length: 61 }, (_, index) => {
                const x = domain[0] + ((domain[1] - domain[0]) * index) / 60;
                return { x, y: normalFrequency(x, mean, deviation, values.length, width), title: "" };
            }),
        });
    }

    return {
        title: `Histograma · ${attributeLabel(attribute)}`,
        layers,
        xDomain: domain,
        xTicks: spaced(bins.map((bin) => ({ x: bin.from, label: decimal(bin.from) }))),
        xTitle: attributeLabel(attribute),
        yTitle: "Actividades",
    };
}

// Promedio por mes (recibe todas las actividades).
export function monthlyPlot(records: ActivityRecord[], attribute: StatAttribute, onlyLatest: boolean): Plot | null {
    const months = monthlyMeans(records, attribute, onlyLatest);
    if (months.length < 2) return null;
    const points = months.map((month) => ({
        x: month.x, y: month.value,
        title: `${month.label}: ${decimal(month.value)} (${month.count} actividades)`,
    }));

    return {
        title: `Promedio mensual · ${attributeLabel(attribute)}`,
        layers: [{ kind: "line", data: points }, { kind: "points", data: points }],
        xDomain: [-0.5, months[months.length - 1].x + 0.5],
        xTicks: spaced(months.map((month) => ({ x: month.x, label: month.label })), 8),
        xTitle: "Mes",
        yTitle: attributeLabel(attribute),
        fromZero: false,
        decimals: true,
    };
}

// Correlación (solo puntos) o regresión lineal (puntos y recta) de `y` sobre `x`.
export function scatterPlot(
    records: ActivityRecord[], x: StatAttribute, y: StatAttribute, regression: boolean,
): Plot | null {
    const points = pairs(records, x, y);
    const r = pearson(points);
    const line = linearRegression(points);
    if (r == null || line == null) return null;

    const xs = points.map((point) => point.x);
    const margin = (Math.max(...xs) - Math.min(...xs)) * 0.03;
    const dots: PlotLayer = {
        kind: "points",
        data: points.map((point) => ({
            x: point.x, y: point.y, title: `${point.record.userCode}: ${decimal(point.x)} y ${decimal(point.y)}`,
        })),
    };
    const sign = line.slope < 0 ? "−" : "+";

    return {
        title: regression
            ? `Regresión lineal · ${y.label} = ${decimal(line.intercept)} ${sign} ${decimal(Math.abs(line.slope), 4)} × ${x.label} (R² = ${decimal(r * r)})`
            : `Correlación · ${x.label} y ${y.label} (r = ${decimal(r)})`,
        layers: regression ? [dots, { kind: "line", data: fitted(points, line.slope, line.intercept) }] : [dots],
        xDomain: [Math.min(...xs) - margin, Math.max(...xs) + margin],
        xTicks: ticks(Math.min(...xs), Math.max(...xs)),
        xTitle: attributeLabel(x),
        yTitle: attributeLabel(y),
        fromZero: false,
        decimals: true,
    };
}

// UC-602: reparto de las actividades por una categoría, para la dona.
export function categorySlices(data: ActivityRecord[], category: CategoryID): DonutDatum[] {
    const info = CATEGORIES[category];
    return info.values.map((value, index) => ({
        key: value,
        label: value,
        count: data.filter((record) => info.read(record) === value).length,
        // El último valor es "Sin dato", en gris.
        tone: index === 0 ? "1" : index === 1 ? "2" : "none",
    }));
}
