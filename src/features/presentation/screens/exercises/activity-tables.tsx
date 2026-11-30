// UC-202 (ejercicios): estadísticas avanzadas en tablas, como en Antropometría.
// Incluye chi cuadrada.
// UC-602: las cifras se calculan en activity-tables-data.ts.
import { useState } from "react";
import { activityVariables } from "../../../../core/application/usecases/statistics/chiVariables";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Group } from "../../../../core/models/group";
import { AdvancedStatistics } from "../../shared/components/advanced-statistics";
import { Card } from "../../shared/components/card";
import { SelectField } from "../../shared/components/select-field";
import { build, independenceWarning, KINDS, type Kind } from "./activity-tables-data";

interface ActivityTablesProps {
    records: ActivityRecord[];
    data: ActivityRecord[];
    type: ActivityType;
    onlyLatest: boolean;
    // Para cruzar por grupo ULV en chi cuadrada.
    groups: Group[] | null;
    groupID: number | null;
}

export function ActivityTables({ records, data, type, onlyLatest, groups, groupID }: ActivityTablesProps) {
    const [kind, setKind] = useState<Kind>("central");

    return (
        <Card>
            <h2>Estadísticas avanzadas</h2>
            <AdvancedStatistics
                selector={<SelectField label="Tipo de estadística" value={kind} options={KINDS}
                    onChange={(e) => setKind(e.target.value as Kind)} />}
                table={kind === "chi" ? null : build(kind, records, data, type, onlyLatest)}
                records={data} variables={activityVariables(type, groups, groupID)}
                initial={["gender", "level-distance"]} counted="Actividades" warning={independenceWarning(data)} />
        </Card>
    );
}
