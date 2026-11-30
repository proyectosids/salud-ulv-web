// Consultar actividades físicas (exercise/UC_201_consultAll) y sus estadísticas
// (UC_202_statistics). Solo lectura: filtros comunes y dos vistas.
// Usa los componentes compartidos de encabezado, filtros, listado y errores.
import { useState } from "react";
import { ACTIVITY_LABELS, activityColumns } from "../../../../core/application/usecases/activities/activityColumns";
import {
    EMPTY_ACTIVITY_QUERY, queryActivities, searchRecords, type ActivityQuery,
} from "../../../../core/application/usecases/activities/filterActivities";
import { ListActivitiesUseCase } from "../../../../core/application/usecases/activities/listByType-usecase";
import { ListAllUsersUseCase } from "../../../../core/application/usecases/users/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import type { ActivityType } from "../../../../core/models/activity-record";
import { ActivityRepo } from "../../../services/activity-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useActivities } from "../../hooks/activity-states";
import { useUsers } from "../../hooks/user-states";
import { ActivitiesTable } from "../../shared/components/activities-table";
import { ActivityFilters } from "../../shared/components/activity-filters";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { ControlBar } from "../../shared/components/control-bar";
import { MessageCard } from "../../shared/components/empty-state";
import { ErrorCard } from "../../shared/components/error-card";
import { ListCard } from "../../shared/components/list-card";
import { PageHeader } from "../../shared/components/page-header";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { SortFields } from "../../shared/components/sort-fields";
import { ACTIVITY_TYPE_OPTIONS } from "../../shared/helpers/options";
import { paginate } from "../../shared/helpers/pagination";
import { ActivityStatistics } from "./activity-statistics";
import "./exercises-screen.css";

// Piezas de la pantalla: los repositorios leen el token de la sesión guardada.
const sessions = new SessionStorageRepo();
const token = () => sessions.read()?.token ?? null;
const userRepo = new UserRepo(token);
// Los usuarios sirven para saber si alguien buscado existe; los grupos, para filtrar.
const userUsecases = {
    listUsers: new ListAllUsersUseCase(userRepo),
    listGroups: new ListGroupsUseCase(userRepo),
};
const listActivities = new ListActivitiesUseCase(new ActivityRepo(token));

type View = "data" | "statistics";

// `onExport` abre la exportación con el tipo, los filtros y el orden actuales.
interface ExercisesScreenProps {
    onUnauthorized: () => void;
    onExport: (type: ActivityType, query: ActivityQuery) => void;
}

export function ExercisesScreen({ onUnauthorized, onExport }: ExercisesScreenProps) {
    const [type, setType] = useState<ActivityType>("walk");
    const [view, setView] = useState<View>("data");
    const [query, setQuery] = useState<ActivityQuery>(EMPTY_ACTIVITY_QUERY);
    const [page, setPage] = useState(1);
    // Datos de la API.
    const { records, loading, error, reload } = useActivities(listActivities, type, onUnauthorized);
    const { users, groups, groupsError } = useUsers(userUsecases, onUnauthorized);

    // Cualquier cambio de tipo, búsqueda, filtro u orden vuelve a la primera página.
    const change = (values: Partial<ActivityQuery>) => {
        setQuery((current) => ({ ...current, ...values }));
        setPage(1);
    };

    const chooseType = (next: ActivityType) => {
        setType(next);
        // El modo solo aplica a caminata y el orden puede no existir en otro tipo.
        const exists = activityColumns(next).some((column) => column.id === query.sortKey);
        change({ mode: "", ...(exists ? {} : { sortKey: "registeredAt", order: "desc" }) });
    };

    const typeName = ACTIVITY_LABELS[type].toLowerCase();
    const columns = activityColumns(type);
    const results = queryActivities(records ?? [], groups, query, type);
    const { pages, current, rows } = paginate(results, page);

    // Explica por qué la lista quedó vacía.
    const emptyMessage = () => {
        if ((records ?? []).length === 0) return `No hay actividades de ${typeName} registradas.`;
        if (query.from !== "" && query.to !== "" && query.from > query.to) {
            return "La fecha inicial es posterior a la final.";
        }
        if (query.search.trim() === "") return "No hay actividades con los filtros elegidos.";
        if (searchRecords(records!, query.search).length > 0) {
            return "El usuario tiene actividades, pero no cumplen los filtros elegidos.";
        }
        // Sin la lista de usuarios no se puede saber si la persona existe.
        if (users == null) return "No hay actividades de ese usuario.";
        return searchRecords(users, query.search).length > 0
            ? `El usuario existe, pero no tiene actividades de ${typeName}.`
            : "No existe un usuario con esa matrícula o nombre.";
    };

    return (
        <div className="page exercises">
            {/* Título y total de registros del tipo elegido. */}
            <PageHeader title="Ejercicios" total={records && (
                <><strong>{records.length}</strong> registros de {typeName}</>
            )}>
                {records && <Button onClick={() => onExport(type, query)}>Exportar</Button>}
            </PageHeader>

            <ControlBar>
                <SegmentedControl label="Vista" value={view} onChange={setView}
                    options={[{ value: "data", label: "Datos" }, { value: "statistics", label: "Estadísticas" }]} />
                <SegmentedControl label="Tipo de actividad" value={type} options={ACTIVITY_TYPE_OPTIONS}
                    onChange={chooseType} />
            </ControlBar>

            <Card>
                <ActivityFilters type={type} query={query} groups={groups} onChange={change} />
                {groupsError && <AlertMessage message={`No se pudieron consultar los grupos. ${groupsError}`} />}
            </Card>

            {/* Estados de carga y de error. */}
            {loading && <p role="status">Cargando actividades...</p>}

            {error && <ErrorCard message={`No se pudieron consultar las actividades. ${error}`} onRetry={reload} />}

            {/* Sin actividades no se grafica nada: solo el mensaje. */}
            {records && view === "statistics" && (
                results.length === 0 ? (
                    <MessageCard>{emptyMessage()}</MessageCard>
                ) : (
                    <ActivityStatistics type={type} records={results} search={query.search} groups={groups}
                        groupID={query.groupID} />
                )
            )}

            {records && view === "data" && (
                <ListCard title={`Actividades de ${typeName}`} page={current} pages={pages} onPage={setPage}
                    controls={(
                        <SortFields options={columns.map((column) => ({ value: column.id, label: column.label }))}
                            sortKey={query.sortKey} order={query.order} onSortKey={(sortKey) => change({ sortKey })}
                            onOrder={(order) => change({ order })} />
                    )}
                    empty={results.length === 0 && emptyMessage()}
                    footer={`${results.length} de ${records.length} registros`}>
                    <ActivitiesTable columns={columns} records={rows} />
                </ListCard>
            )}
        </div>
    );
}
