// UC-601: sección Actividad física. Paso 2 (qué datos) y su tabla.
// UC-602: y sus gráficas (activity-catalog.ts).
import { useState } from "react";
import {
    CATEGORIES, statAttributes, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
import { ACTIVITY_LABELS, activityColumns } from "../../../../core/application/usecases/activities/activityColumns";
import { queryActivities, type ActivityQuery } from "../../../../core/application/usecases/activities/filterActivities";
import { ListActivitiesUseCase } from "../../../../core/application/usecases/activities/listByType-usecase";
import { activityListTable } from "../../../../core/application/usecases/export/activityTables";
import { ListAllUsersUseCase } from "../../../../core/application/usecases/users/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import type { ActivityType } from "../../../../core/models/activity-record";
import { ActivityRepo } from "../../../services/activity-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useActivities } from "../../hooks/activity-states";
import { useUsers } from "../../hooks/user-states";
import { ActivityFilters } from "../../shared/components/activity-filters";
import { AlertMessage } from "../../shared/components/alert-message";
import { Card } from "../../shared/components/card";
import { ErrorCard } from "../../shared/components/error-card";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { SelectField } from "../../shared/components/select-field";
import type { RecordScope } from "../../shared/components/scope-control";
import { ToggleChips } from "../../shared/components/toggle-chips";
import { ACTIVITY_TYPE_OPTIONS, SCOPE_LABELS } from "../../shared/helpers/options";
import { activityCatalog, activityChartSummary } from "./activity-catalog";
import { compareOptions } from "./anthro-catalog";
import { ExportFile } from "./export-file";
import { singleTable } from "./export-tables";

const sessions = new SessionStorageRepo();
const token = () => sessions.read()?.token ?? null;
const userRepo = new UserRepo(token);
const userUsecases = {
    listUsers: new ListAllUsersUseCase(userRepo),
    listGroups: new ListGroupsUseCase(userRepo),
};
const listActivities = new ListActivitiesUseCase(new ActivityRepo(token));

// Todas las columnas del tipo, marcadas al empezar.
const allColumns = (type: ActivityType): ReadonlySet<string> =>
    new Set(activityColumns(type).map((column) => column.id));

interface ActivitiesExportProps {
    // Tipo y filtros que traía la pantalla de Ejercicios.
    initialType: ActivityType;
    initialQuery: ActivityQuery;
    onUnauthorized: () => void;
}

export function ActivitiesExport({ initialType, initialQuery, onUnauthorized }: ActivitiesExportProps) {
    const [type, setType] = useState<ActivityType>(initialType);
    const [query, setQuery] = useState<ActivityQuery>(initialQuery);
    const [columns, setColumns] = useState<ReadonlySet<string>>(() => allColumns(initialType));
    const { records, loading, error, reload } = useActivities(listActivities, type, onUnauthorized);
    const { groups, groupsError } = useUsers(userUsecases, onUnauthorized);

    // UC-602: opciones de las gráficas.
    const [scope, setScope] = useState<RecordScope>("all");
    const [compare, setCompare] = useState("durationMs");
    const [category, setCategory] = useState<CategoryID>("gender");

    const change = (values: Partial<ActivityQuery>) => setQuery((current) => ({ ...current, ...values }));

    // Cada tipo tiene sus propias columnas.
    const chooseType = (next: ActivityType) => {
        setType(next);
        setColumns(allColumns(next));
        const exists = activityColumns(next).some((column) => column.id === query.sortKey);
        change({ mode: "", ...(exists ? {} : { sortKey: "registeredAt", order: "desc" }) });
    };

    // Sin los grupos no se puede filtrar por grupo: mejor no exportar de más.
    const missingGroups = query.groupID != null && groups == null;
    const found = queryActivities(records ?? [], groups, query, type);
    const noMatches = found.length === 0;
    const onlyLatest = scope === "latest";
    // El modo de registro solo existe en caminata.
    const categories = (Object.keys(CATEGORIES) as CategoryID[])
        .filter((id) => type === "walk" || id !== "recordingMode");
    const chosenCategory = categories.includes(category) ? category : "gender";

    return (
        <>
            <Card>
                <div className="export-step">
                    <h2>2. Datos</h2>
                    <SegmentedControl label="Tipo de actividad" value={type} options={ACTIVITY_TYPE_OPTIONS}
                        onChange={chooseType} />
                </div>

                {groupsError && <AlertMessage message={`No se pudieron consultar los grupos. ${groupsError}`} />}

                {/* Qué registros: los mismos filtros de la pantalla de Ejercicios. */}
                <div className="export-filters">
                    <ActivityFilters type={type} query={query} groups={groups} onChange={change} groupSelect />
                </div>

                <div className="export-fields">
                    <ToggleChips title="Columnas" options={activityColumns(type)} selected={columns}
                        onChange={setColumns} />
                </div>
            </Card>

            {loading && <p role="status">Cargando datos...</p>}

            {error && <ErrorCard message={`No se pudieron consultar los datos. ${error}`} onRetry={reload} />}

            {records && (
                <ExportFile
                    build={(mode) => {
                        const table = activityListTable(records, groups, type, query, columns, mode);
                        return singleTable(missingGroups ? { ...table, rows: [] } : table);
                    }}
                    catalog={activityCatalog(type, missingGroups ? [] : found, groups, query.groupID, onlyLatest,
                        compare, chosenCategory)}
                    chartSummary={`${ACTIVITY_LABELS[type]} · ${activityChartSummary(found, onlyLatest)} · ${
                        activityListTable(records, groups, type, query, columns, "web").summary.split(" · ")[1]}`}
                    chartControls={(
                        <>
                            <SelectField label="Actividades de las gráficas" value={scope}
                                onChange={(e) => setScope(e.target.value as RecordScope)}
                                options={[{ value: "all", label: SCOPE_LABELS.activities.all },
                                    { value: "latest", label: SCOPE_LABELS.activities.latest }]} />
                            <SelectField label="Comparar con (correlación y regresión)" value={compare}
                                onChange={(e) => setCompare(e.target.value)}
                                options={compareOptions(statAttributes(type))} />
                            <SelectField label="Repartir la dona por" value={chosenCategory}
                                onChange={(e) => setCategory(e.target.value as CategoryID)}
                                options={categories.map((id) => ({ value: id, label: CATEGORIES[id].label }))} />
                        </>
                    )}
                    emptyMessage={missingGroups ? "No se puede filtrar por grupo en este momento."
                        : columns.size === 0 ? "Elige al menos una columna."
                        : noMatches && records.length > 0 ? "No hay datos a exportar con los filtros elegidos."
                        : "No hay datos a exportar."} />
            )}
        </>
    );
}
