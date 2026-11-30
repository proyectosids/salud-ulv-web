// Gráficas avanzadas de usuarios, organizadas como la pantalla admin de
// antropométricos de la app: tipo de gráfica, atributo y tipo de estadística,
// con la gráfica a la izquierda y las cifras a la derecha.
import { useState } from "react";
import type { UserRecord } from "../../../../core/models/user-record";
import {
    linearRegression, modes, numericStatistics, registrationsByMonth,
} from "../../../../core/application/usecases/users/userStatistics";
import { FieldGrid } from "../../shared/components/field-grid";
import { SelectField } from "../../shared/components/select-field";
import { StatChart } from "../../shared/components/stat-chart";
import { StatTile } from "../../shared/components/stat-tile";
import { agePlot, CHARTS, registrationsPlot, type Attribute, type ChartKind } from "./statistics-charts";

type StatKind = "central" | "spread";

// UC-602: las gráficas se arman en statistics-charts.ts (las usa la exportación).
const format = (value: number | null) =>
    value == null ? "—" : value.toLocaleString("es-MX", { maximumFractionDigits: 2 });

export function AdvancedCharts({ users }: { users: UserRecord[] }) {
    // Lo elegido en los tres selectores.
    const [attribute, setAttribute] = useState<Attribute>("age");
    const [chart, setChart] = useState<ChartKind>("histogram");
    const [statKind, setStatKind] = useState<StatKind>("central");

    // Si el tipo elegido no existe para el atributo, se usa el primero.
    const kind = CHARTS[attribute].some((option) => option.value === chart) ? chart : CHARTS[attribute][0].value;

    // Datos del atributo: edades, o registros de cada mes.
    const ages = users.flatMap((user) => (user.age == null ? [] : [user.age]));
    const months = registrationsByMonth(users);
    const values = attribute === "age" ? ages : months.map((month) => month.count);

    const stats = numericStatistics(values);
    const mode = modes(values);
    const trend = kind === "regression" ? linearRegression(values.map((y, x) => ({ x, y }))) : null;
    const plot = attribute === "age" ? agePlot(ages, kind) : registrationsPlot(months, kind);

    return (
        <div>
            <h3>Gráficas</h3>
            <FieldGrid spaced>
                <SelectField label="Tipo de gráfica" value={kind} options={CHARTS[attribute]}
                    onChange={(e) => setChart(e.target.value as ChartKind)} />
                <SelectField label="Atributo" value={attribute}
                    onChange={(e) => setAttribute(e.target.value as Attribute)}
                    options={[{ value: "age", label: "Edad" }, { value: "registrations", label: "Registros por mes" }]} />
                <SelectField label="Tipo de estadística" value={statKind}
                    onChange={(e) => setStatKind(e.target.value as StatKind)}
                    options={[{ value: "central", label: "Tendencia central" }, { value: "spread", label: "Distribución" }]} />
            </FieldGrid>

            <div className="advanced-body">
                {plot ? (
                    <StatChart title={attribute === "age" ? "Edad (años)" : "Registros por mes"} {...plot} />
                ) : (
                    <p className="chart" role="status">No hay datos suficientes para esta gráfica con los filtros elegidos.</p>
                )}

                {/* Cifras del atributo elegido. */}
                <div className="advanced-side">
                    <h3>{attribute === "age" ? "Estadísticas de edad" : "Registros al mes"}</h3>
                    {statKind === "central" ? (
                        <>
                            <StatTile label="Media" value={format(stats.mean)} />
                            <StatTile label="Mediana" value={format(stats.median)} />
                            <StatTile label="Moda" value={mode.length === 0 ? "—" : mode.slice(0, 2).map(format).join(" y ")} />
                        </>
                    ) : (
                        <>
                            <StatTile label="Desviación estándar" value={format(stats.deviation)} />
                            <StatTile label="Mínimo" value={format(stats.min)} />
                            <StatTile label="Máximo" value={format(stats.max)} />
                            <StatTile label="Rango" value={format(stats.range)} />
                        </>
                    )}
                    {trend && <StatTile label="Tendencia" value={format(trend.slope)} detail="registros más por mes" />}
                </div>
            </div>
        </div>
    );
}
