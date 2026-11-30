// UC-602: exportar los datos y gráficas de un solo usuario (los de su página).
import { useState } from "react";
import { ACTIVITY_LABELS, activityColumns } from "../../../../core/application/usecases/activities/activityColumns";
import { ANTHRO_COLUMNS } from "../../../../core/application/usecases/export/anthroTables";
import { anthroDay, activityDay } from "../../../../core/application/usecases/groups/groupPeriods";
import { searchUsers } from "../../../../core/application/usecases/users/filterUsers";
import { GetUserDataUseCase } from "../../../../core/application/usecases/users/getData-usecase";
import { activityDataset, anthroDataset, entriesIn } from "../../../../core/application/usecases/users/personData";
import { fullName, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import {
    dayNumber, periodChoices, periodKey, periodLabel, shiftPeriod, type ViewMode,
} from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { ExportTable, ValueMode } from "../../../../core/models/export";
import type { UserData } from "../../../../core/models/user-data";
import type { UserRecord } from "../../../../core/models/user-record";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useUserData } from "../../hooks/user-states";
import { Card } from "../../shared/components/card";
import { ErrorCard } from "../../shared/components/error-card";
import { FieldGrid } from "../../shared/components/field-grid";
import { PeriodSelect } from "../../shared/components/period-select";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { SelectField } from "../../shared/components/select-field";
import { TextField } from "../../shared/components/text-field";
import { ToggleChips } from "../../shared/components/toggle-chips";
import { ACTIVITY_TYPE_OPTIONS } from "../../shared/helpers/options";
import { anthroDonut, activityDonut } from "../users/user-donuts";
import { correlationPlot, histogramPlot, regressionPlot, seriesPlot } from "../users/user-plots";
import { firstToLast, periodSummary, statisticsTable } from "../users/user-tables";
import { chartTypes, plotChart, type ChartCatalog } from "./chart-catalog";
import { compareOptions } from "./anthro-catalog";
import { ExportFile } from "./export-file";
import type { PersonRequest } from "./export-requests";
import { statisticsExport } from "./export-tables";
import { INCLUDE_OPTIONS, type Include } from "./include-options";

const sessions = new SessionStorageRepo();
const getData = new GetUserDataUseCase(new UserRepo(() => sessions.read()?.token ?? null));

// Opciones de usuarios visibles a la vez; con la búsqueda se llega a los demás.
const MAX_OPTIONS = 200;

// Datos de la persona: van en el encabezado, no en cada renglón.
const PERSON_COLUMNS = new Set(["userCode", "name", "gender", "age", "memberType", "groupName"]);

const SECTIONS: { value: PersonRequest["section"]; label: string }[] =
    [{ value: "activity", label: "Actividad física" }, { value: "anthro", label: "Antropometría" }];

const VIEWS: { value: ViewMode; label: string }[] = [
    { value: "each", label: "Datos individuales" }, { value: "week", label: "Semana" },
    { value: "month", label: "Mes" }, { value: "year", label: "Año" },
];

const columnsOf = (section: PersonRequest["section"], type: ActivityType) =>
    (section === "anthro" ? ANTHRO_COLUMNS : activityColumns(type)).filter((column) => !PERSON_COLUMNS.has(column.id));

function PersonData({ userCode, initial, onUnauthorized }: {
    userCode: string;
    initial: PersonRequest | null;
    onUnauthorized: () => void;
}) {
    const { data, loading, error, reload } = useUserData(getData, userCode, onUnauthorized);

    if (loading) return <p role="status">Cargando datos del usuario...</p>;
    if (error || !data) {
        return (
            <ErrorCard message={`No se pudieron consultar los datos del usuario. ${error?.message ?? ""}`}
                onRetry={reload} />
        );
    }
    return <PersonContent data={data} initial={initial} />;
}

function PersonContent({ data, initial }: { data: UserData; initial: PersonRequest | null }) {
    const [section, setSection] = useState(initial?.section ?? "activity");
    const [type, setType] = useState<ActivityType>(initial?.type ?? "walk");
    const [mode, setMode] = useState<ViewMode>(initial?.mode ?? "each");
    const [chosen, setChosen] = useState<{ mode: ViewMode; key: number } | null>(
        initial?.period == null ? null : { mode: initial.mode, key: initial.period });
    const [include, setInclude] = useState<Include>("data");
    const [compare, setCompare] = useState("");
    // null = todas las columnas.
    const [chosenColumns, setColumns] = useState<ReadonlySet<string> | null>(null);

    const anthro = section === "anthro";
    const dataset = anthro ? anthroDataset(data.anthropometrics, data.user.gender)
        : activityDataset(data.activities[type], type);
    const now = new Date();
    const today = dayNumber(now.getFullYear(), now.getMonth(), now.getDate());
    const days = dataset.entries.map((entry) => entry.day);
    // Por defecto, el último periodo con datos, como en la página del usuario.
    const period = mode === "each" ? 0
        : chosen?.mode === mode ? chosen.key : periodKey(days[days.length - 1] ?? today, mode);
    const entries = mode === "each" ? dataset.entries : entriesIn(dataset.entries, mode, period);
    const previous = mode === "each" ? [] : entriesIn(dataset.entries, mode, shiftPeriod(period, mode, -1));
    const inView = <T,>(records: T[], dayOf: (record: T) => number) =>
        (mode === "each" ? records : records.filter((record) => periodKey(dayOf(record), mode) === period));

    const options = columnsOf(section, type);
    const columns = options.filter((column) => chosenColumns == null || chosenColumns.has(column.id));

    const name = anthro ? "Antropometría" : `Actividad física (${ACTIVITY_LABELS[type].toLowerCase()})`;
    const when = mode === "each" ? "todos los datos" : periodLabel(period, mode);
    const summary = `${fullName(data.user) || NO_DATA} (${data.user.userCode}) · ${name} · ${when}`;
    // La matrícula no va en el nombre del archivo.
    const fileName = anthro ? "usuario_antropometria" : `usuario_${ACTIVITY_LABELS[type].toLowerCase()}`;

    // Los registros, del más reciente al más antiguo.
    const rows = (valueMode: ValueMode) => {
        if (anthro) {
            const list = inView(data.anthropometrics, anthroDay)
                .toSorted((a, b) => Date.parse(b.registeredAt) - Date.parse(a.registeredAt));
            const used = ANTHRO_COLUMNS.filter((column) => columns.some((item) => item.id === column.id));
            return list.map((record) => used.map((column) => column[valueMode](record)));
        }
        const list = inView(data.activities[type], activityDay)
            .toSorted((a, b) => Date.parse(b.registeredAt) - Date.parse(a.registeredAt));
        const used = activityColumns(type).filter((column) => columns.some((item) => item.id === column.id));
        return list.map((record) => used.map((column) => column[valueMode](record)));
    };

    const statistics = (): ExportTable[] => {
        if (include !== "statistics" || entries.length === 0) return [];
        return [
            mode === "each" ? firstToLast(dataset, entries, anthro) : periodSummary(dataset, entries, previous),
            ...(["central", "spread", "trends", "correlation", "normality"] as const)
                .map((kind) => statisticsTable(kind, dataset, entries, mode)),
        ].map((table) => statisticsExport(table, summary, fileName));
    };

    const other = (index: number) => {
        const found = dataset.measures.findIndex((measure) => measure.id === compare);
        const preferred = dataset.measures.findIndex((measure) => measure.id === (anthro ? "weight" : "durationMs"));
        if (found >= 0 && found !== index) return found;
        return preferred !== index && preferred >= 0 ? preferred : index === 0 ? 1 : 0;
    };
    const donut = anthro ? anthroDonut(dataset, data.user.gender) : activityDonut(data, type, mode);

    const catalog: ChartCatalog = {
        types: chartTypes("line", "bar", "histogram", "correlation", "regression", "donut"),
        series: dataset.measures.map((measure) => ({ id: measure.id, label: measure.label })),
        initialSeries: [anthro ? "bodyFatPercentage" : "distance"],
        build: (chart, series) => {
            const attribute = dataset.measures.findIndex((measure) => measure.id === series);
            if (attribute < 0 || entries.length === 0) return null;
            const context = {
                dataset, entries, mode, period, attribute, other: other(attribute),
                noun: anthro ? "Registro" : "Actividad",
            };
            if (chart === "donut") {
                const pie = donut(entries, attribute, mode === "each" ? null : period);
                return pie.data.some((item) => item.count > 0) ? { kind: "donut", ...pie } : null;
            }
            const plot = chart === "line" || chart === "bar" ? seriesPlot(context, chart)
                : chart === "histogram" ? histogramPlot(context)
                : chart === "correlation" ? correlationPlot(context) : regressionPlot(context);
            const { range, unit } = dataset.measures[attribute];
            return plotChart(plot, plot?.band && range
                ? `La franja verde es el rango normal: ${range.min} a ${range.max} ${unit}.` : undefined);
        },
    };

    return (
        <>
            <Card>
                <div className="export-step">
                    <h2>Qué exportar</h2>
                    <SegmentedControl label="Sección" value={section} options={SECTIONS} onChange={setSection} />
                    {!anthro && (
                        <SegmentedControl label="Tipo de actividad" value={type} options={ACTIVITY_TYPE_OPTIONS}
                            onChange={setType} />
                    )}
                    <SegmentedControl label="Ver por" value={mode} options={VIEWS} onChange={setMode} />
                    <SegmentedControl label="Incluir en los datos" value={include} options={INCLUDE_OPTIONS}
                        onChange={setInclude} />
                </div>
                {mode !== "each" && (
                    <FieldGrid className="export-filters">
                        <PeriodSelect mode={mode} value={period} choices={periodChoices(days, today, mode)}
                            onChange={(key) => setChosen({ mode, key })} />
                    </FieldGrid>
                )}
                <div className="export-fields">
                    <ToggleChips title="Columnas" options={options}
                        selected={new Set(columns.map((column) => column.id))} onChange={setColumns} />
                </div>
            </Card>

            <ExportFile
                build={(valueMode) => ({
                    title: `Usuario ${data.user.userCode} · ${name}`,
                    fileName,
                    summary,
                    tables: columns.length === 0 ? [] : [{
                        title: anthro ? "Registros antropométricos" : "Actividades", fileName, summary,
                        columns: columns.map((column) => column.label), rows: rows(valueMode),
                    }, ...statistics()],
                })}
                catalog={catalog}
                chartControls={(
                    <SelectField label="Comparar con (correlación)" value={compare || (anthro ? "weight" : "durationMs")}
                        onChange={(e) => setCompare(e.target.value)} options={compareOptions(dataset.measures)} />
                )}
                emptyMessage={columns.length === 0 ? "Elige al menos una columna." : "No hay datos a exportar."} />
        </>
    );
}

interface PersonExportProps {
    users: UserRecord[];
    initial: PersonRequest | null;
    onUnauthorized: () => void;
}

export function PersonExport({ users, initial, onUnauthorized }: PersonExportProps) {
    const [search, setSearch] = useState("");
    const [userCode, setUserCode] = useState(initial?.userCode ?? "");

    const found = searchUsers(users, search);
    // El elegido se conserva aunque la búsqueda ya no lo muestre.
    const current = users.find((user) => user.userCode === userCode);
    const listed = found.slice(0, MAX_OPTIONS);
    const options = current && !listed.includes(current) ? [current, ...listed] : listed;

    return (
        <>
            <Card>
                <FieldGrid search>
                    <TextField label="Buscar por matrícula o nombre" type="search" value={search}
                        onChange={(e) => setSearch(e.target.value)} />
                    <SelectField label="Usuario" value={userCode} onChange={(e) => setUserCode(e.target.value)}
                        options={[{ value: "", label: "Elige un usuario" }, ...options.map((user) =>
                            ({ value: user.userCode, label: `${user.userCode} · ${fullName(user) || NO_DATA}` }))]} />
                </FieldGrid>
                {found.length > MAX_OPTIONS && (
                    <p className="list-count">
                        Se muestran {MAX_OPTIONS} de {found.length} usuarios; escribe para encontrar a los demás.
                    </p>
                )}
            </Card>

            {userCode !== "" && (
                <PersonData key={userCode} userCode={userCode} onUnauthorized={onUnauthorized}
                    initial={initial?.userCode === userCode ? initial : null} />
            )}
        </>
    );
}
