// UC-302: estadísticas avanzadas en tablas. Incluye chi cuadrada.
// UC-602: las cifras se calculan en anthro-tables-data.ts.
import { useState } from "react";
import { anthroVariables } from "../../../../core/application/usecases/statistics/chiVariables";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { Group } from "../../../../core/models/group";
import { AdvancedStatistics } from "../../shared/components/advanced-statistics";
import { Card } from "../../shared/components/card";
import { SelectField } from "../../shared/components/select-field";
import { build, independenceWarning, KINDS, type Kind } from "./anthro-tables-data";

interface AnthroTablesProps {
    records: Anthropometric[];
    data: Anthropometric[];
    onlyLatest: boolean;
    // Para cruzar por grupo ULV en chi cuadrada.
    groups: Group[] | null;
    groupID: number | null;
}

export function AnthroTables({ records, data, onlyLatest, groups, groupID }: AnthroTablesProps) {
    const [kind, setKind] = useState<Kind>("central");

    return (
        <Card>
            <h2>Estadísticas avanzadas</h2>
            <AdvancedStatistics
                selector={<SelectField label="Tipo de estadística" value={kind} options={KINDS}
                    onChange={(e) => setKind(e.target.value as Kind)} />}
                table={kind === "chi" ? null : build(kind, records, data, onlyLatest)}
                records={data} variables={anthroVariables(groups, groupID)} initial={["gender", "range-bmi"]}
                counted={onlyLatest ? "Personas" : "Registros"} warning={independenceWarning(data)} />
        </Card>
    );
}
