// UC-202 (ejercicios): evolución de una sola persona, actividad por actividad.
import { useState } from "react";
import { formatActivityDate } from "../../../../core/application/usecases/activities/activityColumns";
import {
    attributeLabel, formatStat, history, statAttributes, valuesOf, type StatAttribute,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { fullName, genderLabel, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import { linearRegression, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import { Card } from "../../shared/components/card";
import { EmptyState } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { SelectField } from "../../shared/components/select-field";
import { StatChart } from "../../shared/components/stat-chart";
import { StatisticsTable, type StatisticsTableData } from "../../shared/components/statistics-table";
import { decimal, spaced, type Plot } from "../anthropometrics/anthro-plots";

type ChartKind = "line" | "bar" | "regression";

const CHARTS: { value: ChartKind; label: string }[] = [
    { value: "line", label: "Lineal" },
    { value: "bar", label: "Barras" },
    { value: "regression", label: "Regresión lineal" },
];

// Milisegundos de un mes en promedio, para la pendiente "por mes".
const MONTH_MS = 30.44 * 24 * 60 * 60 * 1000;

// "27/11"
const shortDay = (value: string) => formatActivityDate(value).slice(0, 5);

function personPlot(records: ActivityRecord[], attribute: StatAttribute, kind: ChartKind): Plot | null {
    const values = history(records, attribute);
    if (values.length < 2) return null;
    const unit = attribute.unit ? ` ${attribute.unit}` : "";

    // En la regresión el eje X es el tiempo real; en las otras, un lugar por actividad.
    const start = Date.parse(values[0].record.registeredAt);
    const points = values.map(({ record, value }, index) => ({
        x: kind === "regression" ? (Date.parse(record.registeredAt) - start) / MONTH_MS : index,
        y: value,
        title: `${formatActivityDate(record.registeredAt)}: ${formatStat(attribute, value)}${unit}`,
    }));
    const last = points[points.length - 1].x;
    const base = { yTitle: attributeLabel(attribute), fromZero: false, decimals: true };

    if (kind === "regression") {
        const line = linearRegression(points);
        if (!line) return null;
        return {
            ...base,
            title: `Regresión lineal · ${attribute.label}: ${line.slope > 0 ? "+" : ""}${decimal(line.slope, attribute.decimals + 1)}${unit} por mes`,
            layers: [
                { kind: "points", data: points },
                { kind: "line", data: [0, last].map((x) => ({ x, y: line.intercept + line.slope * x, title: "" })) },
            ],
            xDomain: [-last * 0.03, last * 1.03],
            xTicks: Array.from({ length: 6 }, (_, index) => {
                const x = (last * index) / 5;
                const date = new Date(start + x * MONTH_MS);
                return { x, label: date.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit" }) };
            }),
            xTitle: "Fecha",
        };
    }

    return {
        ...base,
        title: attributeLabel(attribute),
        layers: kind === "bar"
            ? [{ kind: "bars", data: points.map((p) => ({ from: p.x - 0.5, to: p.x + 0.5, y: p.y, title: p.title })) }]
            : [{ kind: "line", data: points }, { kind: "points", data: points }],
        // Las barras parten de cero para no exagerar las diferencias.
        fromZero: kind === "bar",
        xDomain: [-0.5, points.length - 0.5],
        xTicks: spaced(values.map(({ record }, x) => ({ x, label: shortDay(record.registeredAt) }))),
        xTitle: "Actividad",
    };
}

// Cambios entre la primera y la última actividad.
function changes(records: ActivityRecord[], attributes: StatAttribute[]): StatisticsTableData {
    return {
        caption: "Cambios entre la primera y la última actividad",
        head: ["Atributo", "Primera", "Última", "Cambio", "Cambio %", "Media", "Mínimo", "Máximo"],
        rows: attributes.filter((attribute) => attribute.id !== "age").map((attribute) => {
            const values = history(records, attribute).map((item) => item.value);
            const stats = numericStatistics(valuesOf(records, attribute));
            const first = values.length ? values[0] : null;
            const last = values.length ? values[values.length - 1] : null;
            const change = values.length > 1 ? last! - first! : null;
            const sign = change != null && change > 0 ? "+" : "";
            return [
                attributeLabel(attribute), formatStat(attribute, first), formatStat(attribute, last),
                change == null ? "—" : `${sign}${change.toFixed(attribute.decimals)}`,
                change == null || !first ? "—" : `${sign}${((change * 100) / first).toFixed(1)} %`,
                formatStat(attribute, stats.mean), formatStat(attribute, stats.min), formatStat(attribute, stats.max),
            ];
        }),
    };
}

export function ActivityPerson({ records, type }: { records: ActivityRecord[]; type: ActivityType }) {
    const [chart, setChart] = useState<ChartKind>("line");
    const [attributeID, setAttributeID] = useState("distance");

    const attributes = statAttributes(type).filter((attribute) => attribute.id !== "age");
    // Si el atributo elegido no existe en este tipo, se usa la distancia.
    const attribute = attributes.find((item) => item.id === attributeID)
        ?? attributes.find((item) => item.id === "distance")!;
    const person = records[0];
    const plot = personPlot(records, attribute, chart);

    return (
        <>
            <Card>
                <h2>Evolución de {fullName(person) || NO_DATA}</h2>
                <p>
                    Matrícula {person.userCode} · {genderLabel(person)} ·
                    {" "}{person.age == null ? "edad sin dato" : `${person.age} años`} · {records.length}
                    {" "}{records.length === 1 ? "actividad" : "actividades"}
                </p>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={CHARTS}
                        onChange={(e) => setChart(e.target.value as ChartKind)} />
                    <SelectField label="Atributo" value={attribute.id}
                        options={attributes.map((item) => ({ value: item.id, label: item.label }))}
                        onChange={(e) => setAttributeID(e.target.value)} />
                </FieldGrid>
                {plot ? <StatChart {...plot} /> : (
                    <EmptyState>Se necesitan al menos dos actividades con este dato para graficar.</EmptyState>
                )}
            </Card>

            <Card>
                <StatisticsTable table={changes(records, attributes)} />
            </Card>
        </>
    );
}
