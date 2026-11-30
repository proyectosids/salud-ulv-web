// UC-202 (ejercicios): estadísticas de las actividades de un tipo, organizadas
// como las de Antropometría. Si la búsqueda deja a una sola persona, se muestra
// además su evolución. Los recuadros de medias y los avisos son compartidos.
import { useState } from "react";
import {
    attributeLabel, CATEGORIES, countPeople, latestPerPerson, statAttributes, valuesOf, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
// UC-602: el promedio por grupo y la dona se comparten con la exportación.
import { groupMeanBars } from "../../../../core/application/usecases/users/groupMeans";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Group } from "../../../../core/models/group";
import { ActivityMeanTiles } from "../../shared/components/activity-mean-tiles";
import { BarChart } from "../../shared/components/bar-chart";
import { Card } from "../../shared/components/card";
import { DonutChart } from "../../shared/components/donut-chart";
import { EmptyState } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { ScopeControl, type RecordScope } from "../../shared/components/scope-control";
import { SelectField } from "../../shared/components/select-field";
import { StatChart } from "../../shared/components/stat-chart";
import { ActivityPerson } from "./activity-person";
import { categorySlices, histogramPlot, monthlyPlot, scatterPlot } from "./activity-plots";
import { ActivityTables } from "./activity-tables";

interface ActivityStatisticsProps {
    type: ActivityType;
    /** Actividades ya filtradas y buscadas. */
    records: ActivityRecord[];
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

export function ActivityStatistics({ type, records, search, groups, groupID }: ActivityStatisticsProps) {
    const [chart, setChart] = useState<ChartKind>("histogram");
    const [attributeID, setAttributeID] = useState("distance");
    const [compareID, setCompareID] = useState("durationMs");
    const [categoryID, setCategoryID] = useState<CategoryID>("gender");
    const [scope, setScope] = useState<RecordScope>("all");

    const people = countPeople(records);
    if (search.trim() !== "" && people === 1) {
        return (
            <>
                <ActivityPerson records={records} type={type} />
                <ActivityTables records={records} data={records} type={type} onlyLatest={false}
                    groups={groups} groupID={groupID} />
            </>
        );
    }

    const onlyLatest = scope === "latest";
    const data = onlyLatest ? latestPerPerson(records) : records;

    const attributes = statAttributes(type);
    const find = (id: string) => attributes.find((item) => item.id === id);
    // Al cambiar de tipo, un atributo que no exista se cambia por la distancia.
    const attribute = find(attributeID) ?? find("distance")!;
    // Nunca se compara un atributo consigo mismo.
    const other = (compareID !== attribute.id ? find(compareID) : undefined)
        ?? find(attribute.id === "durationMs" ? "distance" : "durationMs")!;
    const scatter = chart === "correlation" || chart === "regression";
    // El modo de registro solo existe en caminata.
    const categories = (Object.keys(CATEGORIES) as CategoryID[])
        .filter((id) => type === "walk" || id !== "recordingMode");
    const category = categories.includes(categoryID) ? categoryID : "gender";

    const notEnough = <EmptyState>No hay datos suficientes para esta gráfica con los filtros elegidos.</EmptyState>;

    const drawChart = () => {
        if (chart === "donut") {
            return <DonutChart title={`Actividades por ${CATEGORIES[category].label.toLowerCase()}`}
                data={categorySlices(data, category)} />;
        }

        if (chart === "bar") {
            if (groups == null) return <EmptyState>No se pudieron consultar los grupos.</EmptyState>;
            const bars = groupMeanBars(data, groups, groupID, (members) => valuesOf(members, attribute),
                attribute.decimals);
            return bars.length === 0 ? notEnough
                : <BarChart title={`${attributeLabel(attribute)}: promedio por grupo`} data={bars} />;
        }

        const plot = chart === "histogram" ? histogramPlot(data, attribute)
            : chart === "line" ? monthlyPlot(records, attribute, onlyLatest)
            : scatterPlot(data, other, attribute, chart === "regression");
        return plot ? <StatChart {...plot} /> : notEnough;
    };

    const options = attributes.map((item) => ({ value: item.id, label: item.label }));

    return (
        <>
            <ScopeControl value={scope} onChange={setScope} of="activities" />

            <p>
                {data.length} {data.length === 1 ? "actividad" : "actividades"} de {people}
                {" "}{people === 1 ? "persona" : "personas"}, según los filtros.
                {onlyLatest && " La gráfica lineal y las tendencias usan la última de cada mes."}
            </p>

            <ActivityMeanTiles type={type} records={data} raised spaced />

            <Card>
                <h2>Gráficas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={CHARTS}
                        onChange={(e) => setChart(e.target.value as ChartKind)} />
                    <SelectField label="Atributo" value={attribute.id} options={options} disabled={chart === "donut"}
                        onChange={(e) => setAttributeID(e.target.value)} />
                    {chart === "donut" ? (
                        <SelectField label="Repartir por" value={category}
                            options={categories.map((id) => ({ value: id, label: CATEGORIES[id].label }))}
                            onChange={(e) => setCategoryID(e.target.value as CategoryID)} />
                    ) : (
                        <SelectField label="Comparar con (correlación y regresión)" value={other.id} disabled={!scatter}
                            options={options.filter((option) => option.value !== attribute.id)}
                            onChange={(e) => setCompareID(e.target.value)} />
                    )}
                </FieldGrid>
                {drawChart()}
            </Card>

            <ActivityTables records={records} data={data} type={type} onlyLatest={onlyLatest}
                groups={groups} groupID={groupID} />
        </>
    );
}
