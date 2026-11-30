// UC-502: medias contra la base, gráficas y estadísticas avanzadas de los grupos.
// La usan Actividad física y Antropometría.
import { useState, type ReactNode } from "react";
import { variableLabel, type Observation, type Variable } from "../../../../core/application/usecases/groups/compareData";
import type { GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { BarChart } from "../../shared/components/bar-chart";
import { Card } from "../../shared/components/card";
import { ChartFigure, EmptyChart } from "../../shared/components/chart-figure";
import { ChartGrid } from "../../shared/components/chart-grid";
import { FieldGrid } from "../../shared/components/field-grid";
import { SelectField } from "../../shared/components/select-field";
import { StatChart } from "../../shared/components/stat-chart";
import { decimal } from "../anthropometrics/anthro-plots";
// UC-602: las medias y gráficas se arman en compare-charts.ts (las usa la exportación).
import { compareDataCharts, meanRows } from "./compare-charts";
import { buildStatistics, STATISTIC_KINDS, type StatisticKind } from "./compare-statistics";
import { BaseWarning, CompareTable, SeriesKeys } from "./compare-table";
import { signed, type ComparedGroup } from "./compare-types";
import { GROUP_CHARTS, type GroupChartKind } from "./group-plots";

export interface DataSet {
    // Todo lo del periodo.
    observations: Observation[];
    // Lo que se calcula: todo, o lo último de cada persona.
    data: Observation[];
}

interface CompareDataProps {
    groups: ComparedGroup[];
    base: number;
    // En el orden de `groups`.
    sets: DataSet[];
    variables: Variable[];
    mode: GroupPeriod;
    period: number;
    onlyLatest: boolean;
    // "Actividades" o "Registros".
    counted: string;
    meansTitle: string;
    meansNote?: string;
    initialAttribute: string;
    initialCompare: string;
    // Selector de la dona (Actividad física) y la dona del atributo elegido.
    donutSelector?: ReactNode;
    donut: (variable: Variable) => ReactNode;
}

export function CompareData({
    groups, base, sets, variables, mode, period, onlyLatest, counted, meansTitle, meansNote, initialAttribute,
    initialCompare, donutSelector, donut,
}: CompareDataProps) {
    const [chart, setChart] = useState<GroupChartKind>("all");
    const [attributeID, setAttributeID] = useState(initialAttribute);
    const [compareID, setCompareID] = useState(initialCompare);
    const [kind, setKind] = useState<StatisticKind>("central");
    const [statisticID, setStatisticID] = useState(initialAttribute);

    const measured = variables.filter((item) => item.measured);
    const position = (id: string) => variables.findIndex((item) => item.id === id);
    // Al cambiar de actividad puede que el atributo elegido ya no exista.
    const pick = (id: string) => {
        const found = measured.findIndex((item) => item.id === id);
        return found >= 0 ? measured[found] : measured.find((item) => item.id === initialAttribute) ?? measured[0];
    };
    const attribute = pick(attributeID);
    const index = position(attribute.id);
    // Nunca se compara un atributo consigo mismo.
    const other = (compareID !== attribute.id ? variables.find((item) => item.id === compareID) : undefined)
        ?? variables.find((item) => item.id !== attribute.id)!;
    const otherIndex = position(other.id);
    const statistic = pick(statisticID);

    const unit = attribute.unit ? ` ${attribute.unit}` : "";
    const label = variableLabel(attribute);

    // Media de cada atributo contra el grupo base.
    const means = meanRows(sets, variables);

    // Gráficas.
    const {
        line, bars, histogram, correlation, coefficients, trends, daily, normality,
    } = compareDataCharts({ groups, sets, variables, index, otherIndex, mode, period });

    const table = buildStatistics(kind, sets, variables, position(statistic.id), onlyLatest, counted);
    const options = (items: Variable[]) => items.map((item) => ({ value: item.id, label: item.label }));

    return (
        <>
            <Card>
                <h2>{meansTitle}</h2>
                {meansNote && <p className="list-count">{meansNote}</p>}
                {sets[base].data.length === 0 && <BaseWarning group={groups[base]} />}
                <CompareTable head="Atributo" groups={groups} base={base} rows={means} />
            </Card>

            <Card>
                <h2>Gráficas comparativas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={GROUP_CHARTS}
                        onChange={(e) => setChart(e.target.value as GroupChartKind)} />
                    <SelectField label="Atributo" value={attribute.id} options={options(measured)}
                        onChange={(e) => setAttributeID(e.target.value)} />
                    <SelectField label="Comparar con (correlación)" value={other.id}
                        options={options(variables.filter((item) => item.id !== attribute.id))}
                        onChange={(e) => setCompareID(e.target.value)} />
                    {donutSelector}
                </FieldGrid>
                <SeriesKeys groups={groups} />
                <ChartGrid kind={chart} options={GROUP_CHARTS} charts={[
                    ["line", line && <StatChart {...line} />],
                    ["bar", bars.length > 0 ? <BarChart title={`Barras · ${label}: media por grupo`} data={bars} /> : null],
                    ["histogram", histogram && <StatChart {...histogram} />],
                    ["correlation", correlation && (
                        <>
                            <StatChart {...correlation} />
                            <p className="list-count">{coefficients}</p>
                        </>
                    )],
                    ["regression", trends && (
                        <>
                            <StatChart {...trends.plot} />
                            <p className="list-count">
                                Cambio por {daily ? "día" : "mes"}:{" "}
                                {trends.slopes.map((item) =>
                                    `${item.name} ${signed(item.slope, (value) => decimal(value, attribute.decimals + 1))}${unit}`)
                                    .join(" · ")}
                            </p>
                        </>
                    )],
                    ["donut", donut(attribute)],
                    ["normality", normality && <StatChart {...normality} />],
                ]} />
            </Card>

            <Card>
                <h2>Estadísticas avanzadas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de estadística" value={kind} options={STATISTIC_KINDS}
                        onChange={(e) => setKind(e.target.value as StatisticKind)} />
                    <SelectField label="Atributo de la estadística" value={statistic.id} options={options(measured)}
                        onChange={(e) => setStatisticID(e.target.value)} />
                </FieldGrid>
                <CompareTable head="Estadística" caption={`${table.caption} · ${variableLabel(statistic)}`}
                    groups={groups} base={base} rows={table.rows} showDifference={false}
                    showPercent={table.showPercent} note={table.note} />
            </Card>
        </>
    );
}

// Una gráfica por grupo, juntas: donas de categoría o de clasificación.
export function GroupDonuts({ title, children }: { title: string; children: ReactNode }) {
    return (
        <ChartFigure title={title}>
            <div className="compare-donuts">{children}</div>
        </ChartFigure>
    );
}

// Cuando ninguna gráfica de la dona se puede hacer.
export function EmptyDonut({ message }: { message: string }) {
    return <EmptyChart title="Dona" message={message} />;
}
