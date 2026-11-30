// UC-301 y UC-302: consultar datos antropométricos y sus estadísticas. Solo
// lectura. Se reescribió el contenido: filtros comunes y dos vistas.
// Usa los componentes compartidos de encabezado, filtros, listado y errores.
import { useState } from "react";
import {
    countUsers, filterRecords, searchRecords, sortRecords,
    type AnthroQuery, type AnthroSortKey, EMPTY_ANTHRO_QUERY,
} from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { columnLabel, FIELDS } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { ListAllAnthropometricsUseCase } from "../../../../core/application/usecases/anthropometrics/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import { AnthroRepo } from "../../../services/anthro-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useAnthro } from "../../hooks/anthro-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { AnthroTable } from "../../shared/components/anthro-table";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { ControlBar } from "../../shared/components/control-bar";
import { MessageCard } from "../../shared/components/empty-state";
import { ErrorCard } from "../../shared/components/error-card";
import { GroupFilter } from "../../shared/components/group-filter";
import { ListCard } from "../../shared/components/list-card";
import { PageHeader } from "../../shared/components/page-header";
import { PersonFilters } from "../../shared/components/person-filters";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { SortFields } from "../../shared/components/sort-fields";
import { paginate } from "../../shared/helpers/pagination";
import { AnthroDetail } from "./anthro-detail";
import { AnthroStatistics } from "./anthro-statistics";
import "./anthro-screen.css";

const sessions = new SessionStorageRepo();
const getToken = () => sessions.read()?.token ?? null;
const usecases = {
    listAll: new ListAllAnthropometricsUseCase(new AnthroRepo(getToken)),
    listGroups: new ListGroupsUseCase(new UserRepo(getToken)),
};

const SORT_OPTIONS: { value: AnthroSortKey; label: string }[] = [
    { value: "registeredAt", label: "Fecha de registro" },
    { value: "userCode", label: "Matrícula" },
    { value: "name", label: "Nombre" },
    { value: "gender", label: "Género" },
    { value: "age", label: "Edad" },
    ...FIELDS.map((field) => ({ value: field.id, label: columnLabel(field) })),
];

type View = "data" | "statistics";

// Por defecto no hace nada (mainWrapper la usa sin propiedades).
const noop = () => {};

interface ListAnthropometricPageProps {
    onUnauthorized?: () => void;
    // Abre la exportación con los filtros y el orden actuales.
    onExport?: (query: AnthroQuery) => void;
}

export function ListAnthropometricPage({ onUnauthorized = noop, onExport }: ListAnthropometricPageProps) {
    const { anthroList, groups, loading, error, groupsError, reload } = useAnthro(usecases, onUnauthorized);
    const [view, setView] = useState<View>("data");
    const [query, setQuery] = useState<AnthroQuery>(EMPTY_ANTHRO_QUERY);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<string | null>(null);

    // Cualquier cambio de búsqueda, filtro u orden vuelve a la primera página.
    const change = (values: Partial<AnthroQuery>) => {
        setQuery((current) => ({ ...current, ...values }));
        setPage(1);
    };

    const records = anthroList ?? [];
    const filtered = filterRecords(records, groups, query);
    const searched = searchRecords(filtered, query.search);
    const results = sortRecords(searched, query.sortKey, query.order);
    const { pages, current, rows } = paginate(results, page);
    const detail = records.find((record) => record.anthropometricID === selected);

    // Explica por qué no hay nada que mostrar.
    const emptyMessage = () => {
        if (records.length === 0) return "No hay registros antropométricos.";
        if (query.search.trim() === "") return "No hay registros con los filtros elegidos.";
        return searchRecords(records, query.search).length > 0
            ? "El usuario existe, pero no cumple los filtros elegidos."
            : "No hay registros de un usuario con esa matrícula o nombre.";
    };

    // Del detalle a las gráficas de esa persona.
    const showEvolution = (userCode: string) => {
        change({ search: userCode });
        setView("statistics");
    };

    return (
        <div className="page anthro">
            <PageHeader title="Antropometría" total={anthroList && (
                <><strong>{records.length}</strong> registros de {countUsers(records)} personas</>
            )}>
                {anthroList && onExport && <Button onClick={() => onExport(query)}>Exportar</Button>}
            </PageHeader>

            {loading && <p role="status">Cargando registros...</p>}

            {error && <ErrorCard message={`No se pudieron consultar los datos. ${error}`} onRetry={reload} />}

            {anthroList && (
                <>
                    <ControlBar>
                        <SegmentedControl label="Vista" value={view} onChange={setView}
                            options={[{ value: "data", label: "Datos" }, { value: "statistics", label: "Estadísticas" }]} />
                    </ControlBar>

                    <Card>
                        <PersonFilters values={query} onChange={change} />
                        <GroupFilter groups={groups} value={query.groupID} onChange={(groupID) => change({ groupID })} />
                        {groups == null && (
                            <AlertMessage message={`No se pudieron consultar los grupos. ${groupsError ?? ""}`} />
                        )}
                    </Card>

                    {view === "statistics" ? (
                        searched.length === 0 ? (
                            <MessageCard>{emptyMessage()}</MessageCard>
                        ) : (
                            <AnthroStatistics records={searched} search={query.search} groups={groups}
                                groupID={query.groupID} />
                        )
                    ) : (
                        <div className="list-layout">
                            <ListCard title="Registros antropométricos" page={current} pages={pages} onPage={setPage}
                                controls={(
                                    <SortFields options={SORT_OPTIONS} sortKey={query.sortKey} order={query.order}
                                        onSortKey={(sortKey) => change({ sortKey })}
                                        onOrder={(order) => change({ order })} />
                                )}
                                empty={results.length === 0 && emptyMessage()}
                                footer={`${results.length} de ${records.length} registros`}>
                                <AnthroTable records={rows} selected={selected} onSelect={setSelected} />
                            </ListCard>

                            {detail && (
                                <AnthroDetail record={detail} onClose={() => setSelected(null)}
                                    onEvolution={() => showEvolution(detail.userCode)} />
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
