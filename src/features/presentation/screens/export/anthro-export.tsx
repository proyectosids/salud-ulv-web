// UC-301 + UC-601: sección Antropometría. Paso 2 (qué datos) y su tabla.
// UC-602: y sus gráficas (anthro-catalog.ts).
import { useState } from "react";
import { ListAllAnthropometricsUseCase } from "../../../../core/application/usecases/anthropometrics/listAll-usecase";
import { ATTRIBUTES, type AttributeID } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import {
    filterRecords, searchRecords, type AnthroQuery,
} from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { ANTHRO_COLUMNS, anthroListTable } from "../../../../core/application/usecases/export/anthroTables";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import { AnthroRepo } from "../../../services/anthro-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useAnthro } from "../../hooks/anthro-states";
import type { RecordScope } from "../../shared/components/scope-control";
import { AlertMessage } from "../../shared/components/alert-message";
import { Card } from "../../shared/components/card";
import { EmptyState } from "../../shared/components/empty-state";
import { ErrorCard } from "../../shared/components/error-card";
import { GroupSelect } from "../../shared/components/group-select";
import { PersonFilters } from "../../shared/components/person-filters";
import { SelectField } from "../../shared/components/select-field";
import { ToggleChips } from "../../shared/components/toggle-chips";
import { SCOPE_LABELS } from "../../shared/helpers/options";
import { anthroCatalog, anthroChartSummary, compareOptions } from "./anthro-catalog";
import { ExportFile } from "./export-file";
import { singleTable } from "./export-tables";

const sessions = new SessionStorageRepo();
const getToken = () => sessions.read()?.token ?? null;
const usecases = {
    listAll: new ListAllAnthropometricsUseCase(new AnthroRepo(getToken)),
    listGroups: new ListGroupsUseCase(new UserRepo(getToken)),
};

interface AnthroExportProps {
    // Filtros que traía la pantalla de Antropometría.
    initialQuery: AnthroQuery;
    onUnauthorized: () => void;
}

export function AnthroExport({ initialQuery, onUnauthorized }: AnthroExportProps) {
    const { anthroList, groups, loading, error, groupsError, reload } = useAnthro(usecases, onUnauthorized);
    const [query, setQuery] = useState<AnthroQuery>(initialQuery);
    const [columns, setColumns] = useState<ReadonlySet<string>>(() => new Set(ANTHRO_COLUMNS.map((column) => column.id)));

    // UC-602: opciones de las gráficas.
    const [scope, setScope] = useState<RecordScope>("latest");
    const [compare, setCompare] = useState<AttributeID>("weight");

    const change = (values: Partial<AnthroQuery>) => setQuery((current) => ({ ...current, ...values }));

    if (loading) return <p role="status">Cargando datos...</p>;

    if (error || !anthroList) {
        return <ErrorCard message={`No se pudieron consultar los datos. ${error ?? ""}`} onRetry={reload} />;
    }

    if (anthroList.length === 0) {
        return <Card><EmptyState>No hay datos a exportar.</EmptyState></Card>;
    }

    // Sin los grupos no se puede filtrar por grupo: mejor no exportar de más.
    const missingGroups = query.groupID != null && groups == null;

    // Las gráficas usan los mismos registros que la tabla.
    const records = missingGroups ? [] : searchRecords(filterRecords(anthroList, groups, query), query.search);
    const onlyLatest = scope === "latest";

    return (
        <>
            <Card>
                <div className="export-step">
                    <h2>2. Datos</h2>
                    <p>Registros antropométricos</p>
                </div>

                {groups == null && (
                    <AlertMessage message={`No se pudieron consultar los grupos. ${groupsError ?? ""}`} />
                )}

                <PersonFilters values={query} onChange={change} className="export-filters">
                    <GroupSelect groups={groups} value={query.groupID} onChange={(groupID) => change({ groupID })} />
                </PersonFilters>

                <div className="export-fields">
                    <ToggleChips title="Columnas" options={ANTHRO_COLUMNS} selected={columns} onChange={setColumns} />
                </div>
            </Card>

            <ExportFile
                build={(mode) => {
                    const table = anthroListTable(anthroList, groups, query, columns, mode);
                    return singleTable(missingGroups ? { ...table, rows: [] } : table);
                }}
                catalog={anthroCatalog(records, groups, query.groupID, onlyLatest, compare)}
                chartSummary={`${anthroChartSummary(records, onlyLatest)} · ${
                    anthroListTable(anthroList, groups, query, columns, "web").summary.split(" · ")[1]}`}
                chartControls={(
                    <>
                        <SelectField label="Registros de las gráficas" value={scope}
                            onChange={(e) => setScope(e.target.value as RecordScope)}
                            options={[{ value: "latest", label: SCOPE_LABELS.records.latest },
                                { value: "all", label: SCOPE_LABELS.records.all }]} />
                        <SelectField label="Comparar con (correlación y regresión)" value={compare}
                            onChange={(e) => setCompare(e.target.value as AttributeID)}
                            options={compareOptions(ATTRIBUTES)} />
                    </>
                )}
                emptyMessage={missingGroups ? "No se puede filtrar por grupo en este momento."
                    : columns.size === 0 ? "Elige al menos una columna."
                    : "No hay datos a exportar con los filtros elegidos."} />
        </>
    );
}
