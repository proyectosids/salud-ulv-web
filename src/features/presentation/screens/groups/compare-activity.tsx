// UC-502: actividad física de los grupos comparados en el periodo. Solo lectura.
import { useState } from "react";
import { ACTIVITY_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import {
    CATEGORIES, latestPerPerson, type CategoryID,
} from "../../../../core/application/usecases/activities/activityStatistics";
import {
    activityObservations, activityVariables,
} from "../../../../core/application/usecases/groups/compareData";
import { activityDay, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import type { ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import { DonutChart, type DonutDatum } from "../../shared/components/donut-chart";
import { MessageCard } from "../../shared/components/empty-state";
import { PeriodPicker } from "../../shared/components/period-picker";
import { ScopeControl, type RecordScope } from "../../shared/components/scope-control";
import { SelectField } from "../../shared/components/select-field";
// UC-602: los registros de cada grupo se preparan en compare-charts.ts.
import { compareActivityRecords } from "./compare-charts";
import { CompareData, EmptyDonut, GroupDonuts } from "./compare-data";
import { comparableAttributes, countLabel, type ComparedGroup } from "./compare-types";

interface CompareActivityViewProps {
    groups: ComparedGroup[];
    base: number;
    activities: Record<ActivityType, ActivityRecord[]>;
    // Tipo elegido para grupos ULV; null con grupos de actividad.
    type: ActivityType | null;
    // Solo caminata: "manual", "automatic" o "" = todos.
    recordingMode: string;
    range: ValueRange;
    mode: GroupPeriod;
    period: number;
    today: number;
    onPeriod: (key: number) => void;
}

export function CompareActivityView({
    groups, base, activities, type, recordingMode, range, mode, period, today, onPeriod,
}: CompareActivityViewProps) {
    const [scope, setScope] = useState<RecordScope>("all");
    const [categoryID, setCategoryID] = useState<CategoryID>("gender");

    const attributes = comparableAttributes(type);
    const { counted, records } =
        compareActivityRecords(groups, activities, type, recordingMode, range, mode, period);
    const days = counted.flat().map(activityDay);
    const summary = groups.map((group, index) => `${group.name} ${records[index].length}`).join(" · ");
    const picker = mode !== "all" && (
        <PeriodPicker mode={mode} value={period} onChange={onPeriod}
            choices={periodChoices(days.length > 0 ? days : [today], today, mode)}
            summary={`${summary} (actividades)`} />
    );

    if (records.every((list) => list.length === 0)) {
        return (
            <>
                {picker}
                <MessageCard>
                    Ninguno de los grupos tiene actividad en este periodo.
                    {(range.min || range.max || recordingMode) && " Revisa los filtros elegidos."}
                </MessageCard>
            </>
        );
    }

    const onlyLatest = scope === "latest";
    const data = records.map((list) => (onlyLatest ? latestPerPerson(list) : list));
    const sets = groups.map((_, index) => ({
        observations: activityObservations(records[index], attributes),
        data: activityObservations(data[index], attributes),
    }));

    // El modo de registro solo existe en caminata.
    const categories = (Object.keys(CATEGORIES) as CategoryID[])
        .filter((id) => type === "walk" || id !== "recordingMode");
    const category = categories.includes(categoryID) ? categoryID : "gender";
    const info = CATEGORIES[category];
    const slices = (list: ActivityRecord[]): DonutDatum[] => info.values.map((value, position) => ({
        key: value,
        label: value,
        count: list.filter((record) => info.read(record) === value).length,
        // El último valor es "Sin dato", en gris.
        tone: position === 0 ? "7" : position === 1 ? "4" : "none",
    }));

    const typeName = type ? ACTIVITY_LABELS[type].toLowerCase() : "su actividad";

    return (
        <>
            {picker}

            <ScopeControl value={scope} onChange={setScope} of="activities" />

            <p>
                {countLabel(data.flat().length, "actividad", "actividades")} de {typeName}, según los filtros.
                {onlyLatest && " La gráfica lineal y las tendencias usan las actividades del periodo."}
            </p>

            <CompareData groups={groups} base={base} sets={sets} variables={activityVariables(attributes)}
                mode={mode} period={period} onlyLatest={onlyLatest} counted="Actividades"
                meansTitle="Media por actividad, contra el grupo base"
                meansNote="Solo cuenta lo hecho desde que cada quien entró a su grupo."
                initialAttribute="distance" initialCompare="durationMs"
                donutSelector={
                    <SelectField label="Repartir la dona por" value={category}
                        options={categories.map((id) => ({ value: id, label: CATEGORIES[id].label }))}
                        onChange={(e) => setCategoryID(e.target.value as CategoryID)} />
                }
                donut={() => (
                    <GroupDonuts title={`Donas · actividades por ${info.label.toLowerCase()}`}>
                        {groups.map((group, index) => (data[index].length === 0
                            ? <EmptyDonut key={group.id} message={`${group.name}: sin actividades.`} />
                            : <DonutChart key={group.id} title={group.name} data={slices(data[index])} />))}
                    </GroupDonuts>
                )} />
        </>
    );
}
