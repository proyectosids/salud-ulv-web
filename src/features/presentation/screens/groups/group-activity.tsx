// UC-501: actividad física de los integrantes en un tipo: periodo, medias,
// gráficas, estadísticas (las de Ejercicios) y listado. Solo lectura.
// Usa los recuadros, el periodo, las gráficas y el listado compartidos.
import { useState } from "react";
import { ACTIVITY_LABELS, activityColumns, type ActivityColumnID } from "../../../../core/application/usecases/activities/activityColumns";
import {
    attributeLabel, CATEGORIES, countPeople, latestPerPerson, statAttributes, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { searchRecords, sortActivities } from "../../../../core/application/usecases/activities/filterActivities";
import { countedActivities } from "../../../../core/application/usecases/groups/groupMembers";
import { activityDay, inPeriod, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { inRange, type ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import type { SortOrder } from "../../../../core/application/usecases/users/filterUsers";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Group } from "../../../../core/models/group";
import type { GroupMember } from "../../../../core/models/group-membership";
import { useKeyedPage } from "../../hooks/page-states";
import { ActivitiesTable } from "../../shared/components/activities-table";
import { ActivityMeanTiles } from "../../shared/components/activity-mean-tiles";
import { BarChart } from "../../shared/components/bar-chart";
import { Card } from "../../shared/components/card";
import { ChartGrid } from "../../shared/components/chart-grid";
import { DonutChart } from "../../shared/components/donut-chart";
import { MessageCard } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import { ListCard } from "../../shared/components/list-card";
import { PeriodPicker } from "../../shared/components/period-picker";
import { ScopeControl, type RecordScope } from "../../shared/components/scope-control";
import { SelectField } from "../../shared/components/select-field";
import { SortFields } from "../../shared/components/sort-fields";
import { StatChart } from "../../shared/components/stat-chart";
import { UserDetail } from "../../shared/components/user-detail";
import { ValueRangeFields } from "../../shared/components/value-range-fields";
import { paginate } from "../../shared/helpers/pagination";
import { ActivityTables } from "../exercises/activity-tables";
// UC-602: las gráficas se arman en group-charts.ts (las usa la exportación).
import { groupActivityCharts } from "./group-charts";
import { GROUP_CHARTS, type GroupChartKind } from "./group-plots";
import { sinceRow } from "./member-rows";

interface GroupActivityViewProps {
    members: GroupMember[];
    // Actividades del tipo elegido (de todos los usuarios).
    activities: ActivityRecord[];
    type: ActivityType;
    // Solo caminata: "manual", "automatic" o "" = todos.
    recordingMode: string;
    mode: GroupPeriod;
    period: number;
    today: number;
    onPeriod: (key: number) => void;
    groups: Group[];
    groupID: number | null;
    search: string;
    resetKey: string;
    selected: string | null;
    onSelect: (userCode: string | null) => void;
    onView: (userCode: string) => void;
}

export function GroupActivityView({
    members, activities, type, recordingMode, mode, period, today, onPeriod, groups, groupID, search, resetKey,
    selected, onSelect, onView,
}: GroupActivityViewProps) {
    const [scope, setScope] = useState<RecordScope>("all");
    const [chart, setChart] = useState<GroupChartKind>("all");
    const [attributeID, setAttributeID] = useState("distance");
    const [compareID, setCompareID] = useState("durationMs");
    const [categoryID, setCategoryID] = useState<CategoryID>("gender");
    const [sortKey, setSortKey] = useState<ActivityColumnID>("registeredAt");
    const [order, setOrder] = useState<SortOrder>("desc");
    const [range, setRange] = useState<ValueRange>({ attribute: "distance", min: "", max: "" });
    const listKey = [resetKey, recordingMode, search, sortKey, order, range.attribute, range.min, range.max].join("|");
    const [chosenPage, setPage] = useKeyedPage(listKey);

    const typeName = ACTIVITY_LABELS[type].toLowerCase();
    // Desde que cada quien entró y, en caminata, con el modo de registro elegido.
    const counted = countedActivities(activities, members)
        .filter((record) => type !== "walk" || recordingMode === "" || record.recordingMode === recordingMode);

    if (counted.length === 0) {
        return (
            <MessageCard>
                No hay actividades de {typeName} de este grupo desde que sus integrantes entraron
                {type === "walk" && recordingMode !== "" ? " con el modo de registro elegido" : ""}.
            </MessageCard>
        );
    }

    const records = inPeriod(counted, activityDay, mode, period);
    const count = (total: number) => `${total} ${total === 1 ? "actividad" : "actividades"}`;
    const picker = mode !== "all" && (
        <PeriodPicker mode={mode} value={period} onChange={onPeriod}
            choices={periodChoices(counted.map(activityDay), today, mode)} summary={count(records.length)} />
    );

    if (records.length === 0) {
        return (
            <>
                {picker}
                <MessageCard>No hay actividades en el periodo elegido.</MessageCard>
            </>
        );
    }

    const onlyLatest = scope === "latest";
    const data = onlyLatest ? latestPerPerson(records) : records;
    const people = countPeople(records);

    const attributes = statAttributes(type);
    // La edad solo sirve para comparar.
    const measured = attributes.filter((item) => item.id !== "age");
    const find = (id: string) => attributes.find((item) => item.id === id);
    const attribute = measured.find((item) => item.id === attributeID) ?? find("distance")!;
    const other = (compareID !== attribute.id ? find(compareID) : undefined)
        ?? find(attribute.id === "durationMs" ? "distance" : "durationMs")!;
    const categories = (Object.keys(CATEGORIES) as CategoryID[])
        .filter((id) => type === "walk" || id !== "recordingMode");
    const category = categories.includes(categoryID) ? categoryID : "gender";

    const { line, bars, histogram, correlation, regression, slices, normal } = groupActivityCharts({
        records, data, type, attribute, other, category, mode, period, groups, groupID,
    });
    const info = CATEGORIES[category];

    // Listado: búsqueda y filtro por valor sobre las actividades del periodo.
    const columns = activityColumns(type);
    const column = columns.some((item) => item.id === sortKey) ? sortKey : "registeredAt";
    const ranged = find(range.attribute) ?? find("distance")!;
    const results = sortActivities(
        searchRecords(records, search).filter((record) => inRange(ranged.value(record), { ...range, attribute: ranged.id })),
        type, column, order,
    );
    const { pages, current, rows } = paginate(results, chosenPage);
    const member = members.find((item) => item.userCode === selected);

    return (
        <>
            {picker}

            <ScopeControl value={scope} onChange={setScope} of="activities" />

            <p>
                {count(data.length)} de {people} {people === 1 ? "persona" : "personas"}, según los filtros.
                {onlyLatest && " La gráfica lineal y las tendencias usan las actividades del periodo."}
            </p>

            <ActivityMeanTiles type={type} records={data} raised />

            <Card>
                <h2>Gráficas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={GROUP_CHARTS}
                        onChange={(e) => setChart(e.target.value as GroupChartKind)} />
                    <SelectField label="Atributo" value={attribute.id}
                        options={measured.map((item) => ({ value: item.id, label: item.label }))}
                        onChange={(e) => setAttributeID(e.target.value)} />
                    <SelectField label="Comparar con (correlación)" value={other.id}
                        options={attributes.filter((item) => item.id !== attribute.id)
                            .map((item) => ({ value: item.id, label: item.label }))}
                        onChange={(e) => setCompareID(e.target.value)} />
                    <SelectField label="Repartir la dona por" value={category}
                        options={categories.map((id) => ({ value: id, label: CATEGORIES[id].label }))}
                        onChange={(e) => setCategoryID(e.target.value as CategoryID)} />
                </FieldGrid>
                <ChartGrid kind={chart} options={GROUP_CHARTS} charts={[
                    ["line", line && <StatChart {...line} />],
                    ["bar", bars.length > 0 ? <BarChart title={`Barras · ${attributeLabel(attribute)}: promedio por grupo`} data={bars} /> : null],
                    ["histogram", histogram && <StatChart {...histogram} />],
                    ["correlation", correlation && <StatChart {...correlation} />],
                    ["regression", regression && <StatChart {...regression} />],
                    ["donut", <DonutChart title={`Dona · actividades por ${info.label.toLowerCase()}`} data={slices} />],
                    ["normality", normal && <StatChart {...normal} />],
                ]} />
            </Card>

            <ActivityTables records={records} data={data} type={type} onlyLatest={onlyLatest}
                groups={groups} groupID={groupID} />

            <div className="list-layout">
                <ListCard title="Listado de actividades" page={current} pages={pages} onPage={setPage}
                    controls={(
                        <>
                            <SortFields options={columns.map((item) => ({ value: item.id, label: item.label }))}
                                sortKey={column} order={order} onSortKey={setSortKey} onOrder={setOrder}
                                descendingFirst />
                            <ValueRangeFields range={{ ...range, attribute: ranged.id }} onChange={setRange}
                                options={attributes.map((item) => ({ value: item.id, label: attributeLabel(item) }))} />
                        </>
                    )}
                    empty={results.length === 0 && "Ninguna actividad coincide con la búsqueda o el filtro por valor."}
                    footer={`${results.length} de ${records.length} actividades · Solo cuenta lo hecho desde que cada quien entró al grupo.`}>
                    <ActivitiesTable columns={columns} onSelect={onSelect} records={rows} />
                </ListCard>

                {member && (
                    <UserDetail user={member} onClose={() => onSelect(null)} onView={() => onView(member.userCode)}
                        extraRows={[sinceRow(member)]} />
                )}
            </div>
        </>
    );
}
