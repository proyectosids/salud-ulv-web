// UC-502: antropometría de los grupos comparados. Como en la consulta de un
// grupo, usa todos los registros de cada integrante. Solo lectura.
import { useState } from "react";
import type { AttributeID } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { countUsers, latestPerUser } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { hasRange } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import { ANTHRO_VARIABLES, anthroObservations } from "../../../../core/application/usecases/groups/compareData";
import { anthroDay, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import type { ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import { DonutChart } from "../../shared/components/donut-chart";
import { MessageCard } from "../../shared/components/empty-state";
import { PeriodPicker } from "../../shared/components/period-picker";
import { ScopeControl, type RecordScope } from "../../shared/components/scope-control";
// UC-602: los registros de cada grupo se preparan en compare-charts.ts.
import { compareAnthroRecords } from "./compare-charts";
import { CompareData, EmptyDonut, GroupDonuts } from "./compare-data";
import { countLabel, type ComparedGroup } from "./compare-types";
import { rangeSlices } from "./range-slices";

interface CompareAnthroViewProps {
    groups: ComparedGroup[];
    base: number;
    // Registros de todos los usuarios.
    anthro: Anthropometric[];
    range: ValueRange;
    mode: GroupPeriod;
    period: number;
    today: number;
    onPeriod: (key: number) => void;
}

export function CompareAnthroView({
    groups, base, anthro, range, mode, period, today, onPeriod,
}: CompareAnthroViewProps) {
    const [scope, setScope] = useState<RecordScope>("latest");

    const { own, records } = compareAnthroRecords(groups, anthro, range, mode, period);
    const days = own.flat().map(anthroDay);
    const summary = groups.map((group, index) => `${group.name} ${records[index].length}`).join(" · ");
    const picker = mode !== "all" && (
        <PeriodPicker mode={mode} value={period} onChange={onPeriod}
            choices={periodChoices(days.length > 0 ? days : [today], today, mode)}
            summary={`${summary} (registros)`} />
    );

    if (records.every((list) => list.length === 0)) {
        return (
            <>
                {picker}
                <MessageCard>
                    Ninguno de los grupos tiene registros antropométricos en este periodo.
                    {(range.min || range.max) && " Revisa el filtro por valor."}
                </MessageCard>
            </>
        );
    }

    const onlyLatest = scope === "latest";
    const data = records.map((list) => (onlyLatest ? latestPerUser(list) : list));
    const sets = groups.map((_, index) => ({
        observations: anthroObservations(records[index]),
        data: anthroObservations(data[index]),
    }));
    // Cuántos integrantes de cada grupo tienen registros.
    const coverage = groups
        .map((group, index) => `${group.name} ${countUsers(records[index])} de ${group.members.length}`)
        .join(" · ");

    return (
        <>
            {picker}

            <ScopeControl value={scope} onChange={setScope} of="records" />

            <p>{countLabel(data.flat().length, "registro", "registros")}, según los filtros.</p>

            <CompareData groups={groups} base={base} sets={sets} variables={ANTHRO_VARIABLES} mode={mode}
                period={period} onlyLatest={onlyLatest} counted={onlyLatest ? "Personas" : "Registros"}
                meansTitle="Media de cada medición, contra el grupo base"
                meansNote={`Integrantes con registros: ${coverage}.`}
                initialAttribute="bmi" initialCompare="weight"
                donut={(variable) => {
                    const id = variable.id as AttributeID;
                    if (!hasRange(id)) {
                        return <EmptyDonut message={`${variable.label} no tiene un rango normal de referencia.`} />;
                    }
                    return (
                        <GroupDonuts title={`Donas · ${variable.label} por clasificación`}>
                            {groups.map((group, index) => {
                                const slices = rangeSlices(data[index], id);
                                return slices.some((slice) => slice.count > 0)
                                    ? <DonutChart key={group.id} title={group.name} data={slices} />
                                    : <EmptyDonut key={group.id} message={`${group.name}: sin datos.`} />;
                            })}
                        </GroupDonuts>
                    );
                }} />
        </>
    );
}
