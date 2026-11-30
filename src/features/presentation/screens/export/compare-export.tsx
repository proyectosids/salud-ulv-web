// UC-602: datos y gráficas de la comparación de grupos (UC-502).
import { useState } from "react";
import { ACTIVITY_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import {
    CATEGORIES, latestPerPerson, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { latestPerUser } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import type { AttributeID } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import {
    ANTHRO_VARIABLES, activityObservations, activityVariables, anthroObservations, variableLabel,
} from "../../../../core/application/usecases/groups/compareData";
import {
    blockedReason, MAX_GROUPS, MIN_GROUPS, orgRows, type Measure,
} from "../../../../core/application/usecases/groups/compareGroups";
import { activityDay, anthroDay } from "../../../../core/application/usecases/groups/groupPeriods";
import { genderLabel } from "../../../../core/application/usecases/users/userLabels";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { ExportChart } from "../../../../core/models/chart";
import type { ExportTable } from "../../../../core/models/export";
import type { ActivityGroup } from "../../../../core/models/group-membership";
import type { GroupDirectory } from "../../hooks/group-states";
import { Card } from "../../shared/components/card";
import { EmptyState } from "../../shared/components/empty-state";
import { FieldGrid } from "../../shared/components/field-grid";
import type { RecordScope } from "../../shared/components/scope-control";
import { SelectField } from "../../shared/components/select-field";
import { decimal } from "../anthropometrics/anthro-plots";
import { categorySlices } from "../exercises/activity-plots";
import {
    compareActivityRecords, compareAnthroRecords, compareDataCharts, compareProgressCharts, compareProgressData,
    meanRows, progressRows,
} from "../groups/compare-charts";
import { buildStatistics, STATISTIC_KINDS } from "../groups/compare-statistics";
import { comparableAttributes, signed, type ComparedGroup } from "../groups/compare-types";
import { comparedGroups } from "../groups/compared-groups";
import { rangeSlices } from "../groups/range-slices";
import { chartTypes, once, plotChart, type ChartCatalog } from "./chart-catalog";
import { compareOptions } from "./anthro-catalog";
import { ExportFile } from "./export-file";
import { EMPTY_COMPARE_REQUEST, type CompareRequest } from "./export-requests";
import { currentPeriod, today } from "./group-period";
import { compareExportTable } from "./group-tables";
import { GroupKindField, GroupViewFields } from "./group-view-fields";
import { INCLUDE_OPTIONS, type Include } from "./include-options";

const MEASURES: { value: Measure; label: string }[] =
    [{ value: "average", label: "Promedio por integrante" }, { value: "total", label: "Total del grupo" }];

interface CompareExportProps {
    directory: GroupDirectory;
    activityGroups: ActivityGroup[];
    activities: Record<ActivityType, ActivityRecord[]>;
    anthro: Anthropometric[];
    initial: CompareRequest | null;
}

export function CompareExport({ directory, activityGroups, activities, anthro, initial }: CompareExportProps) {
    const [view, setView] = useState<CompareRequest>(initial ?? EMPTY_COMPARE_REQUEST);
    const [include, setInclude] = useState<Include>("data");
    const [chosenScope, setScope] = useState<RecordScope | null>(null);
    const [compare, setCompare] = useState("");
    const [statisticID, setStatisticID] = useState("");
    const [category, setCategory] = useState<CategoryID>("gender");

    const change = (values: Partial<CompareRequest>) => setView((current) => ({
        ...current, ...values,
        // Al cambiar de clase se eligen otros grupos.
        ...(values.kind && values.kind !== current.kind ? { ids: [] } : {}),
    }));

    const rows = orgRows(directory.groups, directory.memberships);
    const activityList = activityGroups.map((group) => ({
        id: group.activityGroupID,
        name: group.name,
        type: group.activityType,
        members: directory.memberships.filter((item) => item.activityGroupID === group.activityGroupID).length,
    }));
    const isActivity = view.kind === "activity";
    const chosen = view.ids.filter((id) => (isActivity
        ? activityList.some((group) => group.id === id) : rows.some((row) => row.group.groupID === id)));
    const groups: ComparedGroup[] = comparedGroups(directory, view.kind, chosen, activityList,
        { memberType: view.memberType, gender: view.gender });

    // Lo que se puede elegir en cada lugar: nada repetido ni uno dentro de otro.
    const choicesFor = (position: number) => {
        const others = chosen.filter((_, index) => index !== position);
        const available = isActivity
            ? activityList.filter((group) => group.members > 0 && !others.includes(group.id))
                .map((group) => ({ value: String(group.id), label: group.name }))
            : rows.filter((row) => !others.includes(row.group.groupID) && blockedReason(row, rows, others) == null)
                .map((row) => ({
                    value: String(row.group.groupID), label: `${"\u00A0\u00A0\u00A0".repeat(row.depth)}${row.group.name}`,
                }));
        return [{ value: "", label: position < MIN_GROUPS ? "Elige un grupo" : "Ninguno" }, ...available];
    };
    const choose = (position: number, value: string) => {
        const ids = [...chosen];
        if (value === "") ids.splice(position, 1);
        else ids[position] = Number(value);
        change({ ids });
    };

    const { section } = view;
    const type = isActivity ? null : view.type;
    const { mode, period, label } = currentPeriod(view);
    const scope = chosenScope ?? (section === "anthro" ? "latest" : "all");
    const onlyLatest = scope === "latest";
    const hasWalk = type === "walk" || groups.some((group) => group.activityType === "walk");
    const enough = groups.length >= MIN_GROUPS;

    const sectionName = section === "progress" ? "Progreso" : section === "activity" ? "Actividad física"
        : "Antropometría";
    const typeName = section === "anthro" || !type ? "" : ` · ${ACTIVITY_LABELS[type]}`;
    const title = `Comparación de grupos · ${sectionName}`;
    const fileName = `comparacion_${section === "progress" ? "progreso"
        : section === "activity" ? "actividad" : "antropometria"}`;
    const filters = [view.memberType && `Tipo de miembro: ${view.memberType}`, view.gender && `Género: ${view.gender}`,
        section === "activity" && hasWalk && view.recordingMode
            && `Modo: ${view.recordingMode === "manual" ? "Manual" : "Automático"}`].filter(Boolean);
    const summary = `${groups.map((group) => group.name).join(" vs. ")}${typeName} · ${label}${
        section === "progress" ? ` · ${view.measure === "average" ? "Promedio por integrante" : "Total del grupo"}` : ""
    } · Filtros: ${filters.length === 0 ? "ninguno" : filters.join(", ")}`;
    const keys = groups.map((group) => ({ label: group.name, tone: group.tone }));

    // ---------- Cifras y gráficas de la sección ----------
    const attributes = comparableAttributes(type);
    const ranged = attributes.some((item) => item.id === view.activityRange.attribute) ? view.activityRange
        : { attribute: "distance", min: "", max: "" };
    const activity = enough && section === "activity"
        ? compareActivityRecords(groups, activities, type, hasWalk ? view.recordingMode : "", ranged, mode, period)
        : null;
    const anthroRecords = enough && section === "anthro"
        ? compareAnthroRecords(groups, anthro, view.anthroRange, mode, period) : null;
    const progress = enough && section === "progress"
        ? compareProgressData(groups, activities, type, mode, period) : null;

    const activityData = activity?.records.map((list) => (onlyLatest ? latestPerPerson(list) : list)) ?? [];
    const anthroData = anthroRecords?.records.map((list) => (onlyLatest ? latestPerUser(list) : list)) ?? [];
    const variables = section === "anthro" ? ANTHRO_VARIABLES : activityVariables(attributes);
    const sets = activity ? groups.map((_, index) => ({
        observations: activityObservations(activity.records[index], attributes),
        data: activityObservations(activityData[index], attributes),
    })) : anthroRecords ? groups.map((_, index) => ({
        observations: anthroObservations(anthroRecords.records[index]),
        data: anthroObservations(anthroData[index]),
    })) : [];
    const hasData = progress ? progress.records.some((list) => list.length > 0)
        : sets.some((set) => set.observations.length > 0);

    const measured = variables.filter((item) => item.measured);
    const initialAttribute = section === "anthro" ? "bmi" : "distance";
    const statistic = measured.find((item) => item.id === statisticID)
        ?? measured.find((item) => item.id === initialAttribute)!;

    const days = section === "anthro"
        ? (anthroRecords?.own.flat().map(anthroDay) ?? [])
        : (activity ?? progress)?.counted.flat().map(activityDay) ?? [];

    // ---------- Datos ----------
    const tables = (): ExportTable[] => {
        if (!enough || !hasData) return [];
        const count = (group: ComparedGroup, gender: string) =>
            group.members.filter((member) => genderLabel(member) === gender).length;
        const list: ExportTable = {
            title: "Grupos comparados", fileName, summary,
            columns: ["Grupo", "Ubicación", "Integrantes", "Femenino", "Masculino"],
            rows: groups.map((group) =>
                [group.name, group.path, group.members.length, count(group, "Femenino"), count(group, "Masculino")]),
        };
        if (progress) {
            return [list, compareExportTable("Diferencias contra el grupo base",
                view.measure === "average" ? "Promedio por integrante" : "Total del grupo", groups,
                progressRows(type, progress.totals, view.measure), summary)];
        }
        const means = compareExportTable("Medias contra el grupo base", "Atributo", groups,
            meanRows(sets, variables), summary);
        if (include !== "statistics") return [list, means];
        const position = variables.findIndex((item) => item.id === statistic.id);
        return [list, means, ...STATISTIC_KINDS.map((kind) => {
            const table = buildStatistics(kind.value, sets, variables, position, onlyLatest,
                section === "anthro" ? (onlyLatest ? "Personas" : "Registros") : "Actividades");
            return compareExportTable(`${table.caption} · ${variableLabel(statistic)}`, "Estadística", groups,
                table.rows, summary, { difference: false, percent: table.showPercent });
        })];
    };

    // ---------- Gráficas ----------
    const categories = (Object.keys(CATEGORIES) as CategoryID[])
        .filter((id) => type === "walk" || id !== "recordingMode");
    const chosenCategory = categories.includes(category) ? category : "gender";
    const compared = compare || (section === "anthro" ? "weight" : "durationMs");

    const progressCatalog = (): ChartCatalog => {
        const charts = progress && hasData ? compareProgressCharts({
            groups, activities, type, records: progress.records, measure: view.measure, mode, period,
        }) : null;
        const measure = type === "walk" ? "Pasos" : "Distancia";
        return {
            types: chartTypes("bar", "line", "donut"),
            series: [
                { id: "total", label: measure },
                ...(type == null ? [] : [{ id: "types", label: "Tipos de actividad" }]),
            ],
            initialSeries: ["total", ...(type == null ? [] : ["types"])],
            build: (chart, series): ExportChart | null => {
                if (!charts) return null;
                if (series === "types") {
                    const items = groups.map((group, index) => ({ title: group.name, data: charts.byType[index] }))
                        .filter((item) => item.data.some((slice) => slice.count > 0));
                    return chart === "donut" && items.length > 0 ? {
                        kind: "donuts", title: "Donas · porcentaje por tipo de actividad en cada grupo", items,
                    } : null;
                }
                if (chart === "donut") {
                    return charts.sum > 0 ? {
                        kind: "donut",
                        title: `Dona · parte de cada grupo en la suma de ${measure.toLowerCase()}`,
                        data: charts.share, format: charts.format,
                        center: {
                            value: charts.sum.toLocaleString("es-MX", { maximumFractionDigits: 1 }),
                            caption: charts.unit,
                        },
                    } : null;
                }
                const plot = plotChart(chart === "bar" ? charts.bars : charts.line);
                return plot && { ...plot, keys };
            },
        };
    };

    // Lo que se compara con cada atributo (nunca consigo mismo).
    const otherOf = (series: string) =>
        (compared !== series ? variables.find((item) => item.id === compared) : undefined)
            ?? variables.find((item) => item.id !== series)!;
    const chartsOf = once((series: string) => compareDataCharts({
        groups, sets, variables, index: variables.findIndex((item) => item.id === series),
        otherIndex: variables.indexOf(otherOf(series)), mode, period,
    }));

    const dataCatalog = (): ChartCatalog => ({
        types: chartTypes("line", "bar", "histogram", "correlation", "regression", "donut", "normality"),
        series: measured.map((item) => ({ id: item.id, label: item.label })),
        initialSeries: [initialAttribute],
        build: (chart, series): ExportChart | null => {
            if (!hasData) return null;
            const attribute = variables.find((item) => item.id === series)!;

            if (chart === "donut") {
                if (section === "activity") {
                    const records = activityData;
                    const items = groups.map((group, at) => ({
                        title: group.name,
                        // Colores propios, para no confundirlos con los de los grupos.
                        data: categorySlices(records[at], chosenCategory).map((slice) => ({
                            ...slice,
                            tone: slice.tone === "1" ? "7" as const : slice.tone === "2" ? "4" as const : slice.tone,
                        })),
                    })).filter((item) => item.data.some((slice) => slice.count > 0));
                    return items.length > 0 ? {
                        kind: "donuts",
                        title: `Donas · actividades por ${CATEGORIES[chosenCategory].label.toLowerCase()}`, items,
                    } : null;
                }
                const id = series as AttributeID;
                if (!hasRange(id)) return null;
                const items = groups.map((group, at) => ({ title: group.name, data: rangeSlices(anthroData[at], id) }))
                    .filter((item) => item.data.some((slice) => slice.count > 0));
                return items.length > 0
                    ? { kind: "donuts", title: `Donas · ${attribute.label} por clasificación`, items } : null;
            }

            const result = chartsOf(series);
            if (chart === "bar") {
                return result.bars.length > 0 ? {
                    kind: "bar", title: `Barras · ${variableLabel(attribute)}: media por grupo`, data: result.bars,
                } : null;
            }
            const daily = result.daily ? "día" : "mes";
            const unit = attribute.unit ? ` ${attribute.unit}` : "";
            const plot = chart === "line" ? plotChart(result.line)
                : chart === "histogram" ? plotChart(result.histogram)
                : chart === "normality" ? plotChart(result.normality)
                : chart === "correlation" ? plotChart(result.correlation, result.coefficients)
                : result.trends && plotChart(result.trends.plot, `Cambio por ${daily}: ${result.trends.slopes.map((item) =>
                    `${item.name} ${signed(item.slope, (value) => decimal(value, attribute.decimals + 1))}${unit}`)
                    .join(" · ")}`);
            return plot && { ...plot, keys };
        },
    });

    return (
        <>
            <Card>
                <div className="export-step">
                    <GroupKindField value={view.kind} onChange={(kind) => change({ kind })} />
                </div>
                <FieldGrid className="export-filters">
                    {Array.from({ length: MAX_GROUPS }, (_, position) => (
                        <SelectField key={position}
                            label={position === 0 ? "Grupo base" : `Grupo ${position + 1}${position >= MIN_GROUPS ? " (opcional)" : ""}`}
                            value={String(chosen[position] ?? "")} disabled={position > chosen.length}
                            onChange={(e) => choose(position, e.target.value)} options={choicesFor(position)} />
                    ))}
                </FieldGrid>
                <GroupViewFields view={view} onChange={change} period={period}
                    choices={mode === "all" ? [] : periodChoices(days.length > 0 ? days : [today()], today(), mode)}
                    chooseType={!isActivity} showRecordingMode={section === "activity" && hasWalk} />
                <div className="export-step">
                    {section === "progress" ? (
                        <SelectField label="Medida" value={view.measure} options={MEASURES}
                            onChange={(e) => change({ measure: e.target.value as Measure })} />
                    ) : (
                        <>
                            <SelectField label="Incluir en los datos" value={include}
                                onChange={(e) => setInclude(e.target.value as Include)} options={INCLUDE_OPTIONS} />
                            {include === "statistics" && (
                                <SelectField label="Atributo de las estadísticas" value={statistic.id}
                                    onChange={(e) => setStatisticID(e.target.value)} options={compareOptions(measured)} />
                            )}
                            <SelectField label="Registros para las cifras y gráficas" value={scope}
                                onChange={(e) => setScope(e.target.value as RecordScope)}
                                options={[{ value: "all", label: "Todos" },
                                    { value: "latest", label: "Lo último de cada persona" }]} />
                        </>
                    )}
                </div>
                {section !== "progress" && (view.activityRange.min || view.activityRange.max
                    || view.anthroRange.min || view.anthroRange.max) && (
                    <p className="list-count">Se conserva el filtro por valor que tenía la comparación.</p>
                )}
            </Card>

            {enough ? (
                <ExportFile
                    key={section}
                    build={() => ({ title, fileName, summary, tables: tables() })}
                    catalog={section === "progress" ? progressCatalog() : dataCatalog()}
                    chartControls={section === "progress" ? undefined : (
                        <>
                            <SelectField label="Comparar con (correlación)" value={compared}
                                onChange={(e) => setCompare(e.target.value)} options={compareOptions(variables)} />
                            {section === "activity" && (
                                <SelectField label="Repartir la dona por" value={chosenCategory}
                                    onChange={(e) => setCategory(e.target.value as CategoryID)}
                                    options={categories.map((id) => ({ value: id, label: CATEGORIES[id].label }))} />
                            )}
                        </>
                    )}
                    databaseValues={false}
                    emptyMessage="No hay datos a exportar con lo elegido." />
            ) : (
                <Card><EmptyState>Elige al menos {MIN_GROUPS} grupos para exportar.</EmptyState></Card>
            )}
        </>
    );
}
