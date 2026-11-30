// UC-302: evolución de una sola persona, con todos sus registros.
import { useState } from "react";
import {
    attributeInfo, columnLabel, FIELDS, formatValue, type FieldID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { classify, hasRange, rangeFor } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { history } from "../../../../core/application/usecases/anthropometrics/anthroStatistics";
import { formatInstant, fullName, genderLabel, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import { linearRegression, numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import { Card } from "../../shared/components/card";
import { EmptyState } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { SelectField } from "../../shared/components/select-field";
import { StatChart } from "../../shared/components/stat-chart";
import { decimal, spaced, type Plot } from "./anthro-plots";

type ChartKind = "line" | "bar" | "regression";

const CHARTS: { value: ChartKind; label: string }[] = [
    { value: "line", label: "Lineal" },
    { value: "bar", label: "Barras" },
    { value: "regression", label: "Regresión lineal" },
];

// Días que dura un mes en promedio, para la pendiente "por mes".
const MONTH_MS = 30.44 * 24 * 60 * 60 * 1000;

const shortDay = (instant: string) =>
    new Date(instant).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit" });

function personPlot(records: Anthropometric[], id: FieldID, kind: ChartKind): Plot | null {
    const values = history(records, id);
    if (values.length < 2) return null;
    const info = attributeInfo(id);
    const range = rangeFor(id, records[0].gender);
    const unit = info.unit ? ` ${info.unit}` : "";

    // En la regresión el eje X es el tiempo real; en las otras, un lugar por registro.
    const start = new Date(values[0].record.registeredAt).getTime();
    const points = values.map(({ record, value }, index) => ({
        x: kind === "regression" ? (new Date(record.registeredAt).getTime() - start) / MONTH_MS : index,
        y: value,
        title: `${formatInstant(record.registeredAt)}: ${value.toFixed(info.decimals)}${unit}`,
    }));
    const last = points[points.length - 1].x;
    const base = {
        yTitle: columnLabel(info),
        fromZero: false,
        decimals: true,
        band: range ? [range.min, range.max] as [number, number] : undefined,
    };

    if (kind === "regression") {
        const line = linearRegression(points);
        if (!line) return null;
        return {
            ...base,
            title: `Regresión lineal · ${info.label}: ${line.slope > 0 ? "+" : ""}${decimal(line.slope, info.decimals + 1)}${unit} por mes`,
            layers: [
                { kind: "points", data: points },
                { kind: "line", data: [0, last].map((x) => ({ x, y: line.intercept + line.slope * x, title: "" })) },
            ],
            xDomain: [-last * 0.03, last * 1.03],
            xTicks: Array.from({ length: 6 }, (_, index) => {
                const x = (last * index) / 5;
                return { x, label: shortDay(new Date(start + x * MONTH_MS).toISOString()) };
            }),
            xTitle: "Fecha",
        };
    }

    return {
        ...base,
        title: columnLabel(info),
        layers: kind === "bar"
            ? [{ kind: "bars", data: points.map((p) => ({ from: p.x - 0.5, to: p.x + 0.5, y: p.y, title: p.title })) }]
            : [{ kind: "line", data: points }, { kind: "points", data: points }],
        // Las barras parten de cero para no exagerar las diferencias.
        fromZero: kind === "bar",
        xDomain: [-0.5, points.length - 0.5],
        xTicks: spaced(values.map(({ record }, x) => ({ x, label: shortDay(record.registeredAt) }))),
        xTitle: "Registro",
    };
}

export function AnthroPerson({ records }: { records: Anthropometric[] }) {
    const [chart, setChart] = useState<ChartKind>("line");
    const [attribute, setAttribute] = useState<FieldID>("bodyFatPercentage");

    const sorted = [...records].sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
    const person = sorted[sorted.length - 1];
    const plot = personPlot(sorted, attribute, chart);
    const range = rangeFor(attribute, person.gender);

    return (
        <>
            <Card>
                <h2>Evolución de {fullName(person) || NO_DATA}</h2>
                <p>
                    Matrícula {person.userCode} · {genderLabel(person)} ·
                    {" "}{person.age == null ? "edad sin dato" : `${person.age} años`} · {sorted.length}
                    {" "}{sorted.length === 1 ? "registro" : "registros"}, del {formatInstant(sorted[0].registeredAt)} al
                    {" "}{formatInstant(person.registeredAt)}
                </p>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={CHARTS}
                        onChange={(e) => setChart(e.target.value as ChartKind)} />
                    <SelectField label="Atributo" value={attribute}
                        options={FIELDS.map((field) => ({ value: field.id, label: field.label }))}
                        onChange={(e) => setAttribute(e.target.value as FieldID)} />
                </FieldGrid>
                {plot ? (
                    <>
                        <StatChart {...plot} />
                        <p className="list-count">
                            {range ? `La franja verde es el rango normal: ${range.min} a ${range.max}.`
                                : hasRange(attribute) ? "Sin género registrado: no se muestra rango normal."
                                : "Este atributo no tiene rango de referencia."}
                        </p>
                    </>
                ) : (
                    <EmptyState>Se necesitan al menos dos registros con este dato para graficar.</EmptyState>
                )}
            </Card>

            <Card>
                <div className="table-scroll">
                    <table className="data-table is-numeric">
                        <caption>Cambios entre el primer y el último registro</caption>
                        <thead>
                            <tr>
                                {["Atributo", "Primero", "Último", "Cambio", "Cambio %", "Media", "Mínimo", "Máximo", "Rango actual"]
                                    .map((cell) => <th key={cell} scope="col">{cell}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {FIELDS.map((field) => {
                                const values = history(sorted, field.id).map((item) => item.value);
                                const stats = numericStatistics(values);
                                const first = values.length ? values[0] : null;
                                const last = values.length ? values[values.length - 1] : null;
                                const change = values.length > 1 ? last! - first! : null;
                                const sign = change != null && change > 0 ? "+" : "";
                                const show = (value: number | null) => formatValue(value, field.decimals, "—");
                                return (
                                    <tr key={field.id}>
                                        <th scope="row">{columnLabel(field)}</th>
                                        <td>{show(first)}</td>
                                        <td>{show(last)}</td>
                                        <td>{change == null ? "—" : `${sign}${show(change)}`}</td>
                                        <td>{change == null || !first ? "—" : `${sign}${((change * 100) / first).toFixed(1)} %`}</td>
                                        <td>{show(stats.mean)}</td>
                                        <td>{show(stats.min)}</td>
                                        <td>{show(stats.max)}</td>
                                        <td>{classify(last, field.id, person.gender)
                                            ?? (hasRange(field.id) ? "Sin clasificar" : "Sin rango")}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>
        </>
    );
}
