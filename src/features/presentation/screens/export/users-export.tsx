// UC-601: sección Usuarios. Paso 2 (qué datos) y su tabla.
// UC-602: sus gráficas (users-catalog.ts) y la exportación de un usuario.
import { useState } from "react";
import {
    filteredUsers, STAT_BLOCKS, USER_COLUMNS, userListTable, userStatisticsTable, type UserQuery,
} from "../../../../core/application/usecases/export/userTables";
import { ListAllUsersUseCase } from "../../../../core/application/usecases/users/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useUsers } from "../../hooks/user-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { Card } from "../../shared/components/card";
import { EmptyState } from "../../shared/components/empty-state";
import { ErrorCard } from "../../shared/components/error-card";
import { GroupSelect } from "../../shared/components/group-select";
import { PersonFilters } from "../../shared/components/person-filters";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { ToggleChips } from "../../shared/components/toggle-chips";
import { ExportFile } from "./export-file";
import type { PersonRequest } from "./export-requests";
import { singleTable } from "./export-tables";
import { PersonExport } from "./person-export";
import { usersCatalog } from "./users-catalog";

const sessions = new SessionStorageRepo();
const repo = new UserRepo(() => sessions.read()?.token ?? null);
const usecases = {
    listUsers: new ListAllUsersUseCase(repo),
    listGroups: new ListGroupsUseCase(repo),
};

type Content = "list" | "statistics" | "person";

const CONTENTS: { value: Content; label: string }[] = [
    { value: "list", label: "Lista de usuarios" },
    { value: "statistics", label: "Estadísticas" },
    { value: "person", label: "Un usuario" },
];

interface UsersExportProps {
    // Filtros que traía la pantalla de Usuarios.
    initialQuery: UserQuery;
    // Usuario cuya página se estaba consultando.
    initialPerson: PersonRequest | null;
    onUnauthorized: () => void;
}

export function UsersExport({ initialQuery, initialPerson, onUnauthorized }: UsersExportProps) {
    const { users, groups, loading, error, groupsError, reload } = useUsers(usecases, onUnauthorized);
    const [content, setContent] = useState<Content>(initialPerson ? "person" : "list");
    const [query, setQuery] = useState<UserQuery>(initialQuery);
    const [columns, setColumns] = useState<ReadonlySet<string>>(() => new Set(USER_COLUMNS.map((column) => column.id)));
    const [blocks, setBlocks] = useState<ReadonlySet<string>>(() => new Set(STAT_BLOCKS.map((block) => block.id)));

    const change = (values: Partial<UserQuery>) => setQuery((current) => ({ ...current, ...values }));

    if (loading) return <p role="status">Cargando datos...</p>;

    if (error || !users) {
        return <ErrorCard message={`No se pudieron consultar los datos. ${error ?? ""}`} onRetry={reload} />;
    }

    if (users.length === 0) {
        return <Card><EmptyState>No hay datos a exportar.</EmptyState></Card>;
    }

    if (content === "person") {
        return (
            <>
                <Card>
                    <div className="export-step">
                        <h2>2. Datos</h2>
                        <SegmentedControl label="Contenido" value={content} onChange={setContent} options={CONTENTS} />
                    </div>
                </Card>
                <PersonExport users={users} initial={initialPerson} onUnauthorized={onUnauthorized} />
            </>
        );
    }

    const isList = content === "list";
    // Sin los grupos no se puede filtrar por grupo: mejor no exportar de más.
    const missingGroups = query.groupID != null && groups == null;
    const nothingChosen = (isList ? columns : blocks).size === 0;
    const noMatches = filteredUsers(users, groups, query).length === 0;

    return (
        <>
            <Card>
                <div className="export-step">
                    <h2>2. Datos</h2>
                    <SegmentedControl label="Contenido" value={content} onChange={setContent} options={CONTENTS} />
                </div>

                {groups == null && (
                    <AlertMessage message={`No se pudieron consultar los grupos. ${groupsError ?? ""}`} />
                )}

                {/* Qué registros: los mismos filtros de la pantalla de Usuarios. */}
                <PersonFilters values={query} onChange={change} withSearch={isList} className="export-filters">
                    <GroupSelect groups={groups} value={query.groupID} onChange={(groupID) => change({ groupID })} />
                </PersonFilters>

                {/* Qué columnas o apartados. */}
                <div className="export-fields">
                    {isList
                        ? <ToggleChips title="Columnas" options={USER_COLUMNS} selected={columns} onChange={setColumns} />
                        : <ToggleChips title="Apartados" options={STAT_BLOCKS} selected={blocks} onChange={setBlocks} />}
                </div>
            </Card>

            <ExportFile
                build={(mode) => {
                    const table = isList
                        ? userListTable(users, groups, query, columns, mode)
                        : userStatisticsTable(users, groups, query, blocks, mode);
                    return singleTable(missingGroups ? { ...table, rows: [] } : table);
                }}
                // Como en la web, la búsqueda no aplica a las gráficas.
                catalog={usersCatalog(missingGroups ? [] : filteredUsers(users, groups, query), users, groups,
                    query.groupID)}
                chartSummary={userStatisticsTable(users, groups, query, blocks, "web").summary}
                emptyMessage={missingGroups ? "No se puede filtrar por grupo en este momento."
                    : nothingChosen ? `Elige al menos ${isList ? "una columna" : "un apartado"}.`
                    : noMatches || isList ? "No hay datos a exportar con los filtros elegidos."
                    : "No hay datos a exportar en los apartados elegidos."} />
        </>
    );
}
