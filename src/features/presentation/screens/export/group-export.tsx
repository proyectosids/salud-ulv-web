// UC-602: datos, estadísticas y gráficas de un grupo, como en su consulta (UC-501).
import { useState } from "react";
import { ACTIVITY_LABELS, activityColumns } from "../../../../core/application/usecases/activities/activityColumns";
import {
    CATEGORIES, latestPerPerson, statAttributes, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { searchRecords } from "../../../../core/application/usecases/activities/filterActivities";
import {
    ATTRIBUTES, FIELDS, type AttributeID, type FieldID,
} from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { latestPerUser } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { ANTHRO_COLUMNS } from "../../../../core/application/usecases/export/anthroTables";
import { countedActivities, recordsOfMembers, selectMembers } from "../../../../core/application/usecases/groups/groupMembers";
import { activityDay, anthroDay, inPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { measureName, measureUnit } from "../../../../core/application/usecases/groups/groupProgress";
import { slug } from "../../../../core/application/usecases/export/exportData-usecase";
import { filterUsers } from "../../../../core/application/usecases/users/filterUsers";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { ChartSlice } from "../../../../core/models/chart";
import type { ExportBundle, ExportCell, ExportTable, ValueMode } from "../../../../core/models/export";
import type { ActivityGroup } from "../../../../core/models/group-membership";
import type { GroupDirectory } from "../../hooks/group-states";
import { Card } from "../../shared/components/card";
import { FieldGrid } from "../../shared/components/field-grid";
import { GroupSelect } from "../../shared/components/group-select";
import type { RecordScope } from "../../shared/components/scope-control";
import { SelectField } from "../../shared/components/select-field";
import { TextField } from "../../shared/components/text-field";
import { ToggleChips } from "../../shared/components/toggle-chips";
import { build as anthroStatisticsTable } from "../anthropometrics/anthro-tables-data";
import { build as activityStatisticsTable } from "../exercises/activity-tables-data";
import { groupActivityCharts, groupAnthroCharts, groupProgressCharts } from "../groups/group-charts";
import { compactNumber, formatContribution } from "../groups/group-plots";
import { chartTypes, once, plotChart, type ChartCatalog } from "./chart-catalog";
import { compareOptions } from "./anthro-catalog";
import { ExportFile } from "./export-file";
import type { GroupRequest } from "./export-requests";
import { statisticsExport } from "./export-tables";
import { currentPeriod, today } from "./group-period";
import { rankingColumns } from "./group-tables";
import { GroupKindField, GroupViewFields } from "./group-view-fields";
import { INCLUDE_OPTIONS, type Include } from "./include-options";

const STATISTICS = ["central", "spread", "trends", "correlation", "normality"] as const;

const number = (value: number, digits = 0) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const hoursMinutes = (milliseconds: number) => {
    const minutes = Math.round(milliseconds / 60_000);
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};

const newestFirst = <T extends { registeredAt: string }>(records: T[]) =>
    [...records].sort((a, b) => Date.parse(b.registeredAt) - Date.parse(a.registeredAt));

const bar = (title: string, data: ChartSlice[]) => (data.length > 0 ? { kind: "bar" as const, title, data } : null);

interface GroupExportProps {
    directory: GroupDirectory;
    activityGroups: ActivityGroup[];
    activities: Record<ActivityType, ActivityRecord[]>;
    anthro: Anthropometric[];
    initial: GroupRequest;
}

export function GroupExport({ directory, activityGroups, activities, anthro, initial }: GroupExportProps) {
    const [view, setView] = useState<GroupRequest>(initial);
    const [include, setInclude] = useState<Include>("data");
    // Qué registros se calculan: null = lo que usa la web en cada sección.
    const [chosenScope, setScope] = useState<RecordScope | null>(null);
    const [compare, setCompare] = useState("");
    const [category, setCategory] = useState<CategoryID>("gender");
    // null = todas las columnas.
    const [chosenColumns, setColumns] = useState<ReadonlySet<string> | null>(null);

    const change = (values: Partial<GroupRequest>) => {
        setView((current) => ({ ...current, ...values }));
        // Cada sección y tipo tiene sus propias columnas.
        if ("section" in values || "type" in values || "kind" in values) setColumns(null);
    };

    const { groups, users, memberships } = directory;
    const isActivity = view.kind === "activity";
    const activityGroup = isActivity
        ? activityGroups.find((group) => group.activityGroupID === view.activityGroupID) ?? activityGroups[0] ?? null
        : null;
    const selection = !isActivity ? { kind: "ulv" as const, groupID: view.groupID }
        : activityGroup ? { kind: "activity" as const, activityGroupID: activityGroup.activityGroupID } : null;
    const members = selection ? filterUsers(selectMembers(users, memberships, groups, selection),
        { groupIDs: null, memberType: view.memberType, gender: view.gender }) : [];
    const groupID = isActivity ? null : view.groupID;
    const groupName = activityGroup?.name
        ?? groups.find((group) => group.groupID === groupID)?.name ?? "Toda la universidad";

    const { section } = view;
    const type = activityGroup?.activityType ?? view.type;
    const { mode, period, label } = currentPeriod(view);
    const scope = chosenScope ?? (section === "anthro" ? "latest" : "all");
    const onlyLatest = scope === "latest";

    // Lo que cuenta en cada sección.
    const counted = countedActivities(activities[type], members).filter((record) =>
        section !== "activity" || type !== "walk" || view.recordingMode === ""
        || record.recordingMode === view.recordingMode);
    const activityRecords = inPeriod(counted, activityDay, mode, period);
    const own = recordsOfMembers(anthro, members);
    const anthroRecords = inPeriod(own, anthroDay, mode, period);
    const days = section === "anthro" ? own.map(anthroDay) : counted.map(activityDay);

    const progress = groupProgressCharts({
        members, activities, type, mode, period, groups, groupID, isActivityGroup: isActivity,
    });
    const activityData = onlyLatest ? latestPerPerson(activityRecords) : activityRecords;
    const anthroData = onlyLatest ? latestPerUser(anthroRecords) : anthroRecords;

    const sectionName = section === "progress" ? "Progreso" : section === "activity" ? "Actividad física"
        : "Antropometría";
    const typeName = section === "anthro" ? "" : ` · ${ACTIVITY_LABELS[type]}`;
    const title = `${groupName} · ${sectionName}`;
    const fileName = `grupo_${slug(groupName)}_${slug(sectionName)}`;
    const filters = [view.memberType && `Tipo de miembro: ${view.memberType}`, view.gender && `Género: ${view.gender}`,
        section === "activity" && type === "walk" && view.recordingMode
            && `Modo: ${view.recordingMode === "manual" ? "Manual" : "Automático"}`].filter(Boolean);
    const base = `Grupo: ${groupName}${typeName} · ${label} · ${members.length} integrantes · Filtros: ${
        filters.length === 0 ? "ninguno" : filters.join(", ")}`;
    const summary = view.search.trim() ? `${base} · Búsqueda: ${view.search.trim()}` : base;

    // ---------- Datos ----------
    const allColumns: { id: string; label: string }[] = section === "progress" ? rankingColumns(type)
        : section === "activity" ? activityColumns(type) : ANTHRO_COLUMNS;
    const chosen = (id: string) => chosenColumns == null || chosenColumns.has(id);
    const columns = allColumns.filter((column) => chosen(column.id));

    const listTable = (valueMode: ValueMode): ExportTable => {
        let rows: ExportCell[][];
        let name: string;
        if (section === "progress") {
            const found = new Set(searchRecords(progress.ranking.map((item) => item.member), view.search)
                .map((member) => member.userCode));
            const used = rankingColumns(type).filter((column) => chosen(column.id));
            name = "Integrantes por aporte";
            rows = progress.ranking.filter((item) => found.has(item.member.userCode))
                .map((item) => used.map((column) => column[valueMode](item)));
        } else if (section === "activity") {
            const used = activityColumns(type).filter((column) => chosen(column.id));
            name = "Actividades";
            rows = newestFirst(searchRecords(activityRecords, view.search))
                .map((record) => used.map((column) => column[valueMode](record)));
        } else {
            const used = ANTHRO_COLUMNS.filter((column) => chosen(column.id));
            name = "Registros antropométricos";
            rows = newestFirst(searchRecords(anthroRecords, view.search))
                .map((record) => used.map((column) => column[valueMode](record)));
        }
        return { title: name, fileName, summary, columns: columns.map((column) => column.label), rows };
    };

    // ---------- Estadísticas ----------
    const statistics = (): ExportTable[] => {
        if (include !== "statistics") return [];
        if (section === "progress") {
            if (progress.records.length === 0) return [];
            const { effort, ranking } = progress;
            const active = ranking.filter((item) => item.activities > 0).length;
            return [{
                title: "Totales del grupo", fileName, summary, columns: ["Dato", "Valor"],
                rows: [
                    [`${measureName(type)} (${measureUnit(type)})`, number(effort.total, type === "walk" ? 0 : 1)],
                    ...(type === "walk" ? [["Distancia (km)", number(effort.distanceKm, 1)]] : []),
                    ["Tiempo (horas:minutos)", hoursMinutes(effort.durationMs)],
                    ["Calorías (kcal)", number(effort.calories)],
                    ["Actividades", number(effort.activities)],
                    ["Integrantes con actividad", `${active} de ${members.length}`],
                ],
            }];
        }
        if (section === "activity") {
            return activityData.length === 0 ? [] : STATISTICS.map((kind) => statisticsExport(
                activityStatisticsTable(kind, activityRecords, activityData, type, onlyLatest), summary, fileName));
        }
        return anthroData.length === 0 ? [] : STATISTICS.map((kind) => statisticsExport(
            anthroStatisticsTable(kind, anthroRecords, anthroData, onlyLatest), summary, fileName));
    };

    const bundle = (valueMode: ValueMode): Omit<ExportBundle, "charts"> => ({
        title, fileName, summary,
        tables: columns.length === 0 ? [] : [listTable(valueMode), ...statistics()],
    });

    // ---------- Gráficas ----------
    const categories = (Object.keys(CATEGORIES) as CategoryID[])
        .filter((id) => type === "walk" || id !== "recordingMode");
    const chosenCategory = categories.includes(category) ? category : "gender";

    const progressCatalog = (): ChartCatalog => ({
        types: chartTypes("bar", "donut"),
        series: [
            { id: "bars", label: "Avance en el periodo" },
            { id: "contribution", label: "Aporte al grupo" },
            ...(isActivity ? [] : [{ id: "types", label: "Tipos de actividad" }]),
        ],
        initialSeries: ["bars", "contribution", ...(isActivity ? [] : ["types"])],
        build: (chart, series) => {
            if (series === "bars") return chart === "bar" ? plotChart(progress.bars) : null;
            if (chart !== "donut") return null;
            if (series === "types") {
                return progress.hasTypes
                    ? { kind: "donut", title: "Dona · porcentaje por tipo de actividad", data: progress.byType } : null;
            }
            const { total } = progress.effort;
            return total > 0 ? {
                kind: "donut", title: progress.contributionTitle, data: progress.contributionData,
                format: (value) => formatContribution(value, type),
                center: { value: compactNumber(total, type), caption: measureUnit(type) },
            } : null;
        },
    });

    // Actividad y antropometría: las mismas gráficas por atributo.
    const attributes = section === "activity"
        ? statAttributes(type).filter((item) => item.id !== "age")
        : FIELDS.map((field) => ({ id: field.id, label: field.label }));
    const compareList = section === "activity" ? statAttributes(type) : ATTRIBUTES;
    const compared = compare || (section === "activity" ? "durationMs" : "weight");

    const activityChartsOf = once((series: string) => {
        const list = statAttributes(type);
        const attribute = list.find((item) => item.id === series)!;
        const other = (compared !== series ? list.find((item) => item.id === compared) : undefined)
            ?? list.find((item) => item.id === (series === "durationMs" ? "distance" : "durationMs"))!;
        return {
            attribute,
            ...groupActivityCharts({
                records: activityRecords, data: activityData, type, attribute, other, category: chosenCategory,
                mode, period, groups, groupID,
            }),
        };
    });
    const anthroChartsOf = once((series: string) => {
        const id = series as FieldID;
        const other = (compared !== id ? compared : id === "weight" ? "height" : "weight") as AttributeID;
        return groupAnthroCharts({
            records: anthroRecords, data: anthroData, onlyLatest, attributeID: id, other, mode, period,
            groups, groupID,
        });
    });

    const dataCatalog = (): ChartCatalog => ({
        types: chartTypes("line", "bar", "histogram", "correlation", "regression", "donut", "normality"),
        series: attributes.map((item) => ({ id: item.id, label: item.label })),
        initialSeries: [section === "activity" ? "distance" : "bodyFatPercentage"],
        build: (chart, series) => {
            if (section === "activity") {
                if (activityRecords.length === 0) return null;
                const result = activityChartsOf(series);
                if (chart === "bar") return bar(`Barras · ${result.attribute.label}: promedio por grupo`, result.bars);
                if (chart === "donut") {
                    return {
                        kind: "donut", title: `Dona · actividades por ${CATEGORIES[chosenCategory].label.toLowerCase()}`,
                        data: result.slices,
                    };
                }
                return plotChart(chart === "normality" ? result.normal
                    : result[chart as "line" | "histogram" | "correlation" | "regression"]);
            }

            if (anthroRecords.length === 0) return null;
            const id = series as FieldID;
            const info = ATTRIBUTES.find((item) => item.id === id)!;
            const result = anthroChartsOf(series);
            if (chart === "bar") return bar(`Barras · ${info.label}: promedio por grupo`, result.bars);
            if (chart === "donut") {
                return hasRange(id) && result.slices.some((slice) => slice.count > 0)
                    ? { kind: "donut", title: `Dona · ${info.label} por clasificación`, data: result.slices } : null;
            }
            return plotChart(chart === "normality" ? result.normal
                : result[chart as "line" | "histogram" | "correlation" | "regression"]);
        },
    });

    return (
        <>
            <Card>
                <div className="export-step">
                    <GroupKindField value={view.kind} onChange={(kind) => change({ kind })} />
                </div>
                <FieldGrid className="export-filters">
                    {isActivity ? (
                        <SelectField label="Grupo de actividad" value={String(activityGroup?.activityGroupID ?? "")}
                            onChange={(e) => change({ activityGroupID: Number(e.target.value) })}
                            options={activityGroups.map((group) =>
                                ({ value: String(group.activityGroupID), label: group.name }))} />
                    ) : (
                        <GroupSelect groups={groups} value={view.groupID} allLabel="Toda la universidad"
                            onChange={(groupID) => change({ groupID })} />
                    )}
                    <TextField label="Matrícula o nombre" type="search" value={view.search}
                        onChange={(e) => change({ search: e.target.value })} />
                </FieldGrid>
                <GroupViewFields view={view} onChange={change} period={period}
                    choices={mode === "all" ? [] : periodChoices(days.length > 0 ? days : [today()], today(), mode)}
                    chooseType={!isActivity} showRecordingMode={section === "activity" && type === "walk"} />
                <div className="export-step">
                    <SelectField label="Incluir en los datos" value={include}
                        onChange={(e) => setInclude(e.target.value as Include)} options={INCLUDE_OPTIONS} />
                    {section !== "progress" && (
                        <SelectField label="Registros para las cifras y gráficas" value={scope}
                            onChange={(e) => setScope(e.target.value as RecordScope)}
                            options={[{ value: "all", label: "Todos" },
                                { value: "latest", label: "Lo último de cada persona" }]} />
                    )}
                </div>
                <div className="export-fields">
                    <ToggleChips title="Columnas" options={allColumns}
                        selected={new Set(columns.map((column) => column.id))} onChange={setColumns} />
                </div>
            </Card>

            <ExportFile
                key={section}
                build={bundle}
                catalog={section === "progress" ? progressCatalog() : dataCatalog()}
                chartSummary={base}
                chartControls={section === "progress" ? undefined : (
                    <>
                        <SelectField label="Comparar con (correlación)" value={compared}
                            onChange={(e) => setCompare(e.target.value)} options={compareOptions(compareList)} />
                        {section === "activity" && (
                            <SelectField label="Repartir la dona por" value={chosenCategory}
                                onChange={(e) => setCategory(e.target.value as CategoryID)}
                                options={categories.map((id) => ({ value: id, label: CATEGORIES[id].label }))} />
                        )}
                    </>
                )}
                emptyMessage={members.length === 0 ? "Ningún integrante cumple lo elegido."
                    : columns.length === 0 ? "Elige al menos una columna." : "No hay datos a exportar."} />
        </>
    );
}
