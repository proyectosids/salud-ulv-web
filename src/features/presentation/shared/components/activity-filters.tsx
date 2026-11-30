// Filtros de actividades: los comparten el listado, las estadísticas y la
// exportación. Antes estaba en screens/exercises.
import type { ActivityQuery } from "../../../../core/application/usecases/activities/filterActivities";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { Group } from "../../../../core/models/group";
import { GroupFilter } from "./group-filter";
import { GroupSelect } from "./group-select";
import { PersonFilters } from "./person-filters";
import { RecordingModeSelect } from "./recording-mode-select";
import { TextField } from "./text-field";

interface ActivityFiltersProps {
    type: ActivityType;
    query: ActivityQuery;
    groups: Group[] | null;
    onChange: (values: Partial<ActivityQuery>) => void;
    // La exportación elige el grupo en una sola lista, como las otras secciones.
    groupSelect?: boolean;
}

export function ActivityFilters({ type, query, groups, onChange, groupSelect = false }: ActivityFiltersProps) {
    return (
        <>
            <PersonFilters values={query} onChange={onChange}>
                <TextField label="Desde" type="date" value={query.from} max={query.to || undefined}
                    onChange={(e) => onChange({ from: e.target.value })} />
                <TextField label="Hasta" type="date" value={query.to} min={query.from || undefined}
                    onChange={(e) => onChange({ to: e.target.value })} />
                {/* Solo la caminata distingue registro manual y automático. */}
                {type === "walk" && (
                    <RecordingModeSelect value={query.mode} onChange={(mode) => onChange({ mode })} />
                )}
                {groupSelect && (
                    <GroupSelect groups={groups} value={query.groupID}
                        onChange={(groupID) => onChange({ groupID })} />
                )}
            </PersonFilters>
            {!groupSelect && (
                <GroupFilter groups={groups} value={query.groupID} onChange={(groupID) => onChange({ groupID })} />
            )}
        </>
    );
}
