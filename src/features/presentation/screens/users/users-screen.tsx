// Consultar usuarios (UC_201_consultAll). Solo lectura.
// Usa los componentes compartidos de encabezado, filtros, listado y errores.
import { useState } from "react";
import type { UserQuery } from "../../../../core/application/usecases/export/userTables";
import type { PersonRequest } from "../export/export-requests";
import { filterUsers, searchUsers, sortUsers, type SortKey } from "../../../../core/application/usecases/users/filterUsers";
import { groupWithDescendants } from "../../../../core/application/usecases/users/groupSummary";
import { ListAllUsersUseCase } from "../../../../core/application/usecases/users/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useUsers } from "../../hooks/user-states";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { ErrorCard } from "../../shared/components/error-card";
import { GroupFilter } from "../../shared/components/group-filter";
import { ListCard } from "../../shared/components/list-card";
import { PageHeader } from "../../shared/components/page-header";
import { PersonFilters } from "../../shared/components/person-filters";
import { SortFields } from "../../shared/components/sort-fields";
import { UserDetail } from "../../shared/components/user-detail";
import { paginate } from "../../shared/helpers/pagination";
import { UserPage } from "./user-page";
import { UserStatistics } from "./user-statistics";
import { UsersTable } from "./users-table";
import "./users-screen.css";

// Piezas de la pantalla: el repositorio lee el token de la sesión guardada.
const sessions = new SessionStorageRepo();
const repo = new UserRepo(() => sessions.read()?.token ?? null);
const usecases = {
    listUsers: new ListAllUsersUseCase(repo),
    listGroups: new ListGroupsUseCase(repo),
};

// Opciones de "Ordenar por".
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
    { value: "userCode", label: "Matrícula" },
    { value: "name", label: "Nombre" },
    { value: "gender", label: "Género" },
    { value: "age", label: "Edad" },
    { value: "dateOfBirth", label: "Fecha de nacimiento" },
    { value: "memberType", label: "Tipo de miembro" },
    { value: "groupName", label: "Grupo ULV" },
    { value: "registeredAt", label: "Fecha de registro" },
];

// Búsqueda, filtros y orden al abrir.
const INITIAL_QUERY: UserQuery = {
    search: "", groupID: null, memberType: "", gender: "", sortKey: "userCode", order: "asc",
};

// Pantalla principal: filtros, listado, detalle y estadísticas.
// UC-601: `onExport` abre la exportación con los filtros y el orden actuales.
interface UsersScreenProps {
    onUnauthorized: () => void;
    onExport: (query: UserQuery) => void;
    // UC-602: exportar al usuario cuya página está abierta.
    onExportUser: (request: PersonRequest) => void;
    // UC-202: usuario cuya página está abierta (null = listado) y cómo cambiarlo.
    viewing: string | null;
    onView: (userCode: string | null) => void;
}

export function UsersScreen({ onUnauthorized, onExport, onExportUser, viewing, onView }: UsersScreenProps) {
    // Datos de la API.
    const { users, groups, loading, error, groupsError, reload } = useUsers(usecases, onUnauthorized);
    // Estado de la pantalla: búsqueda, filtros, orden, página y usuario elegido.
    const [query, setQuery] = useState<UserQuery>(INITIAL_QUERY);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<string | null>(null);

    // Cualquier cambio de búsqueda, filtro u orden vuelve a la primera página.
    const change = (values: Partial<UserQuery>) => {
        setQuery((current) => ({ ...current, ...values }));
        setPage(1);
    };

    // Primero se aplican los filtros (también alimentan las gráficas)...
    const filtered = filterUsers(users ?? [], {
        groupIDs: query.groupID == null || groups == null ? null : groupWithDescendants(groups, query.groupID),
        memberType: query.memberType,
        gender: query.gender,
    });
    // ...y sobre eso la búsqueda y el orden, solo para el listado.
    const results = sortUsers(searchUsers(filtered, query.search), query.sortKey, query.order);
    // Paginación y datos del usuario elegido.
    const { pages, current, rows } = paginate(results, page);
    const detail = users?.find((user) => user.userCode === selected);

    // Explica por qué la lista quedó vacía.
    const emptyMessage = () => {
        if ((users ?? []).length === 0) return "No hay usuarios registrados.";
        if (query.search.trim() === "") return "No hay usuarios con los filtros elegidos.";
        return searchUsers(users ?? [], query.search).length > 0
            ? "El usuario existe, pero no cumple los filtros elegidos."
            : "No existe un usuario con esa matrícula o nombre.";
    };

    // UC-202: la página de un usuario. El listado conserva sus filtros para volver.
    if (viewing) {
        return <UserPage onExport={onExportUser} key={viewing} userCode={viewing} onBack={() => onView(null)} onUnauthorized={onUnauthorized} />;
    }

    return (
        <div className="page users">
            {/* Título y total de usuarios registrados. */}
            <PageHeader title="Usuarios" total={users && <><strong>{users.length}</strong> usuarios registrados</>}>
                {users && <Button onClick={() => onExport(query)}>Exportar</Button>}
            </PageHeader>

            {/* Estados de carga y de error. */}
            {loading && <p role="status">Cargando usuarios...</p>}

            {error && <ErrorCard message={`No se pudieron consultar los usuarios. ${error}`} onRetry={reload} />}

            {users && (
                <>
                    <Card>
                        {/* Búsqueda por matrícula o nombre y filtros. */}
                        <PersonFilters values={query} onChange={change} />
                        {/* Filtro de grupo: buscador y selectores en cascada. */}
                        <GroupFilter groups={groups} value={query.groupID}
                            onChange={(groupID) => change({ groupID })} />
                    </Card>

                    {/* Listado y, si hay alguien elegido, su detalle al lado. */}
                    <div className="list-layout">
                        <ListCard title="Lista de usuarios" page={current} pages={pages} onPage={setPage}
                            controls={(
                                <SortFields options={SORT_OPTIONS} sortKey={query.sortKey} order={query.order}
                                    onSortKey={(sortKey) => change({ sortKey })} onOrder={(order) => change({ order })} />
                            )}
                            empty={results.length === 0 && emptyMessage()}
                            footer={`${results.length} de ${users.length} usuarios`}>
                            <UsersTable users={rows} selected={selected} onSelect={setSelected} />
                        </ListCard>

                        {/* Panel de detalle. */}
                        {detail && (
                            <UserDetail user={detail} onClose={() => setSelected(null)}
                                onView={() => onView(detail.userCode)} />
                        )}
                    </div>

                    {/* Gráficas y estadísticas de los usuarios filtrados. */}
                    <UserStatistics users={filtered} allUsers={users} groups={groups}
                        groupID={query.groupID} groupsError={groupsError} />
                </>
            )}
        </div>
    );
}
