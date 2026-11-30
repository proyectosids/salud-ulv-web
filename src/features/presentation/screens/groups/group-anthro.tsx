// UC-501: antropometría de los integrantes: periodo, medias, gráficas,
// estadísticas (las de Antropometría) y listado. Usa todos los registros de cada
// quien, aunque sean de antes de entrar al grupo. Solo lectura.
// Usa los recuadros, el periodo, las gráficas y el listado compartidos.
import { useState } from "react";
import {
    ATTRIBUTES, attributeInfo, columnLabel, FIELDS, readValue, type AttributeID, type FieldID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import {
    countUsers, latestPerUser, searchRecords, sortRecords, type AnthroSortKey,
} from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { recordsOfMembers } from "../../../../core/application/usecases/groups/groupMembers";
import { anthroDay, inPeriod, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { inRange, type ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import type { SortOrder } from "../../../../core/application/usecases/users/filterUsers";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { Group } from "../../../../core/models/group";
import type { GroupMember } from "../../../../core/models/group-membership";
import { useKeyedPage } from "../../hooks/page-states";
import { AnthroMeanTiles } from "../../shared/components/anthro-mean-tiles";
import { AnthroTable } from "../../shared/components/anthro-table";
import { BarChart } from "../../shared/components/bar-chart";
import { Card } from "../../shared/components/card";
import { EmptyChart } from "../../shared/components/chart-figure";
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
import { AnthroTables } from "../anthropometrics/anthro-tables";
// UC-602: las gráficas se arman en group-charts.ts (las usa la exportación).
import { groupAnthroCharts } from "./group-charts";
import { GROUP_CHARTS, type GroupChartKind } from "./group-plots";
import { sinceRow } from "./member-rows";

const SORT_OPTIONS: { value: AnthroSortKey; label: string }[] = [
    { value: "registeredAt", label: "Fecha de registro" },
    { value: "userCode", label: "Matrícula" },
    { value: "name", label: "Nombre" },
    { value: "gender", label: "Género" },
    { value: "age", label: "Edad" },
    ...FIELDS.map((field) => ({ value: field.id, label: columnLabel(field) })),
];

interface GroupAnthroViewProps {
    members: GroupMember[];
    // Registros de todos los usuarios.
    anthro: Anthropometric[];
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

export function GroupAnthroView({
    members, anthro, mode, period, today, onPeriod, groups, groupID, search, resetKey, selected, onSelect, onView,
}: GroupAnthroViewProps) {
    const [scope, setScope] = useState<RecordScope>("latest");
    const [chart, setChart] = useState<GroupChartKind>("all");
    const [attributeID, setAttributeID] = useState<FieldID>("bodyFatPercentage");
    const [compareID, setCompareID] = useState<AttributeID>("weight");
    const [sortKey, setSortKey] = useState<AnthroSortKey>("registeredAt");
    const [order, setOrder] = useState<SortOrder>("desc");
    const [range, setRange] = useState<ValueRange>({ attribute: "bmi", min: "", max: "" });
    // Registro elegido en el listado (para resaltar su fila).
    const [recordID, setRecordID] = useState<string | null>(null);
    const listKey = [resetKey, search, sortKey, order, range.attribute, range.min, range.max].join("|");
    const [chosenPage, setPage] = useKeyedPage(listKey);

    const own = recordsOfMembers(anthro, members);
    if (own.length === 0) {
        return <MessageCard>Los integrantes de este grupo no tienen registros antropométricos.</MessageCard>;
    }

    const records = inPeriod(own, anthroDay, mode, period);
    const count = (total: number) => `${total} ${total === 1 ? "registro" : "registros"}`;
    const picker = mode !== "all" && (
        <PeriodPicker mode={mode} value={period} onChange={onPeriod}
            choices={periodChoices(own.map(anthroDay), today, mode)} summary={count(records.length)} />
    );

    if (records.length === 0) {
        return (
            <>
                {picker}
                <MessageCard>No hay registros en el periodo elegido.</MessageCard>
            </>
        );
    }

    const onlyLatest = scope === "latest";
    const data = onlyLatest ? latestPerUser(records) : records;
    const people = countUsers(records);
    const missing = members.length - people;

    const info = attributeInfo(attributeID);
    // Nunca se compara un atributo consigo mismo.
    const other = compareID !== attributeID ? compareID : attributeID === "weight" ? "height" : "weight";
    const { line, bars, histogram, correlation, regression, slices, normal } = groupAnthroCharts({
        records, data, onlyLatest, attributeID, other, mode, period, groups, groupID,
    });
    const donut = !hasRange(attributeID) ? (
        <EmptyChart title="Dona" message={`${info.label} no tiene un rango normal de referencia.`} />
    ) : slices.some((slice) => slice.count > 0)
        ? <DonutChart title={`Dona · ${info.label} por clasificación`} data={slices} />
        : null;

    // Listado: búsqueda y filtro por valor sobre los registros del periodo.
    const results = sortRecords(
        searchRecords(records, search).filter((record) => inRange(readValue(record, range.attribute as AttributeID), range)),
        sortKey, order,
    );
    const { pages, current, rows } = paginate(results, chosenPage);
    const member = members.find((item) => item.userCode === selected);

    const open = (anthropometricID: string) => {
        const record = records.find((item) => item.anthropometricID === anthropometricID);
        if (!record) return;
        setRecordID(anthropometricID);
        onSelect(record.userCode);
    };

    return (
        <>
            {picker}

            <ScopeControl value={scope} onChange={setScope} of="records" />

            <p>
                {count(data.length)} de {people} {people === 1 ? "persona" : "personas"}, según los filtros.
                {missing > 0 && ` ${missing} ${missing === 1 ? "integrante no tiene" : "integrantes no tienen"} registros${mode === "all" ? "" : " en el periodo"}.`}
            </p>

            <AnthroMeanTiles records={data} raised />

            <Card>
                <h2>Gráficas</h2>
                <FieldGrid spaced>
                    <SelectField label="Tipo de gráfica" value={chart} options={GROUP_CHARTS}
                        onChange={(e) => setChart(e.target.value as GroupChartKind)} />
                    <SelectField label="Atributo" value={attributeID}
                        options={FIELDS.map((item) => ({ value: item.id, label: item.label }))}
                        onChange={(e) => setAttributeID(e.target.value as FieldID)} />
                    <SelectField label="Comparar con (correlación)" value={other}
                        options={ATTRIBUTES.filter((item) => item.id !== attributeID)
                            .map((item) => ({ value: item.id, label: item.label }))}
                        onChange={(e) => setCompareID(e.target.value as AttributeID)} />
                </FieldGrid>
                <ChartGrid kind={chart} options={GROUP_CHARTS} charts={[
                    ["line", line && <StatChart {...line} />],
                    ["bar", bars.length > 0 ? <BarChart title={`Barras · ${columnLabel(info)}: promedio por grupo`} data={bars} /> : null],
                    ["histogram", histogram && <StatChart {...histogram} />],
                    ["correlation", correlation && <StatChart {...correlation} />],
                    ["regression", regression && <StatChart {...regression} />],
                    ["donut", donut],
                    ["normality", normal && <StatChart {...normal} />],
                ]} />
            </Card>

            <AnthroTables records={records} data={data} onlyLatest={onlyLatest} groups={groups} groupID={groupID} />

            <div className="list-layout">
                <ListCard title="Registros antropométricos" page={current} pages={pages} onPage={setPage}
                    controls={(
                        <>
                            <SortFields options={SORT_OPTIONS} sortKey={sortKey} order={order} onSortKey={setSortKey}
                                onOrder={setOrder} descendingFirst />
                            <ValueRangeFields range={range} onChange={setRange}
                                options={ATTRIBUTES.map((item) => ({ value: item.id, label: columnLabel(item) }))} />
                        </>
                    )}
                    empty={results.length === 0 && "Ningún registro coincide con la búsqueda o el filtro por valor."}
                    footer={`${results.length} de ${records.length} registros · La antropometría usa todos los registros de cada integrante, aunque sean de antes de entrar al grupo.`}>
                    <AnthroTable records={rows} selected={selected ? recordID : null} onSelect={open} />
                </ListCard>

                {member && (
                    <UserDetail user={member} onClose={() => onSelect(null)} onView={() => onView(member.userCode)}
                        extraRows={[sinceRow(member)]} />
                )}
            </div>
        </>
    );
}
