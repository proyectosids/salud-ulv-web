// UC-302: estadísticas. Con varias personas se elige entre el último registro de
// cada una o todos; si la búsqueda deja a una sola, se muestra su evolución.
// Los recuadros de medias y los avisos son componentes compartidos.
import { useState } from "react";
import {
    countUsers, latestPerUser,
} from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import {
    attributeInfo, ATTRIBUTES, columnLabel, valuesOf, type AttributeID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
// UC-602: el promedio por grupo y la dona por rango se comparten con la exportación.
import { groupMeanBars } from "../../../../core/application/usecases/users/groupMeans";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { Group } from "../../../../core/models/group";
import { AnthroMeanTiles } from "../../shared/components/anthro-mean-tiles";
import { BarChart } from "../../shared/components/bar-chart";
import { Card } from "../../shared/components/card";
import { DonutChart } from "../../shared/components/donut-chart";
import { EmptyState } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { ScopeControl, type RecordScope } from "../../shared/components/scope-control";
import { SelectField } from "../../shared/components/select-field";
import { StatChart } from "../../shared/components/stat-chart";
import { AnthroPerson } from "./anthro-person";
import { histogramPlot, monthlyPlot, rangeData, scatterPlot } from "./anthro-plots";
import { AnthroTables } from "./anthro-tables";

interface AnthroStatisticsProps {
    /** Registros ya filtrados y buscados. */
    records: Anthropometric[];
    search: string;
    groups: Group[] | null;
    groupID: number | null;
}

type ChartKind = "histogram" | "bar" | "line" | "correlation" | "regression" | "donut";

const CHARTS: { value: ChartKind; label: string }[] = [
    { value: "histogram", label: "Histograma" },
    { value: "bar", label: "Barras" },
    { value: "line", label: "Lineal" },
    { value: "correlation", label: "Correlación" },
    { value: "regression", label: "Regresión lineal" },
    { value: "donut", label: "Dona" },
];

const attributeOptions = ATTRIBUTES.map((item) => ({ value: item.id, label: item.label }));

export function AnthroStatistics({ records, search, groups, groupID }: AnthroStatisticsProps) {
    const [chart, setChart] = useState<ChartKind>("histogram");
    const [attribute, setAttribute] = useState<AttributeID>("bmi");
    const [compare, setCompare] = useState<AttributeID>("weight");
    const [scope, setScope] = useState<RecordScope>("latest");

    const people = countUsers(records);
    if (search.trim() !== "" && people === 1) return <AnthroPerson records={records} />;

    const onlyLatest = scope === "latest";
    const data = onlyLatest ? latestPerUser(records) : records;
    const counted = onlyLatest ? "personas" : "registros";
    const info = attributeInfo(attribute);
    const scatter = chart === "correlation" || chart === "regression";
    // Nunca se compara un atributo consigo mismo.
    const other = compare !== attribute ? compare : attribute === "weight" ? "height" : "weight";

    const notEnough = <EmptyState>No hay datos suficientes para esta gráfica con los filtros elegidos.</EmptyState>;

    const drawChart = () => {
        if (chart === "donut") {
            if (!hasRange(attribute)) {
                return <EmptyState>{info.label} no tiene un rango normal de referencia.</EmptyState>;
            }
            const ranges = rangeData(data, attribute);
            return ranges.every((item) => item.count === 0) ? notEnough
                : <DonutChart title={`${info.label} según rango (${counted})`} data={ranges} />;
        }

        if (chart === "bar") {
            if (groups == null) return <EmptyState>No se pudieron consultar los grupos.</EmptyState>;
            const bars = groupMeanBars(data, groups, groupID, (members) => valuesOf(members, attribute), info.decimals);
            return bars.length === 0 ? notEnough
                : <BarChart title={`${columnLabel(info)}: promedio por grupo`} data={bars} />;
        }

        const plot = chart === "histogram" ? histogramPlot(data, attribute, onlyLatest)
            : chart === "line" ? monthlyPlot(records, attribute, onlyLatest)
            : scatterPlot(data, other, attribute, chart === "regression");
        return plot ? <StatChart {...plot} /> : notEnough;
    };

    return (
        <>
            <ScopeControl value={scope} onChange={setScope} of="records" />

            <p>
                {onlyLatest
                    ? `${people} ${people === 1 ? "persona" : "personas"}, según los filtros. Se usa el último registro de cada persona; la gráfica lineal y las tendencias usan el último de cada mes.`
                    : `${records.length} registros de ${people} ${people === 1 ? "persona" : "personas"}, según los filtros. Cada registro cuenta como un dato.`}
            </p>

            <AnthroMeanTiles records={data} raised spaced />

            <Card>
                <h2>Gráficas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={CHARTS}
                        onChange={(e) => setChart(e.target.value as ChartKind)} />
                    <SelectField label="Atributo" value={attribute} options={attributeOptions}
                        onChange={(e) => setAttribute(e.target.value as AttributeID)} />
                    <SelectField label="Comparar con (correlación y regresión)" value={other} disabled={!scatter}
                        options={attributeOptions.filter((option) => option.value !== attribute)}
                        onChange={(e) => setCompare(e.target.value as AttributeID)} />
                </FieldGrid>
                {drawChart()}
            </Card>

            <AnthroTables records={records} data={data} onlyLatest={onlyLatest} groups={groups} groupID={groupID} />
        </>
    );
}
