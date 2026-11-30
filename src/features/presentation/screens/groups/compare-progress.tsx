// UC-502: progreso de los grupos comparados: diferencia y porcentaje de cambio
// contra la base, gráficas y porcentaje por tipo de actividad.
import type { Measure } from "../../../../core/application/usecases/groups/compareGroups";
import { activityDay, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import { Card } from "../../shared/components/card";
import { ChartLayout } from "../../shared/components/chart-grid";
import { DonutChart } from "../../shared/components/donut-chart";
import { MessageCard } from "../../shared/components/empty-state";
import { PeriodPicker } from "../../shared/components/period-picker";
import { StatChart } from "../../shared/components/stat-chart";
import { EmptyDonut, GroupDonuts } from "./compare-data";
// UC-602: las cifras y gráficas se arman en compare-charts.ts (las usa la exportación).
import { compareProgressCharts, compareProgressData, progressRows } from "./compare-charts";
import { BaseWarning, CompareTable, SeriesKeys } from "./compare-table";
import { number, type ComparedGroup } from "./compare-types";

interface CompareProgressViewProps {
    groups: ComparedGroup[];
    base: number;
    activities: Record<ActivityType, ActivityRecord[]>;
    // Tipo elegido para grupos ULV; null con grupos de actividad.
    type: ActivityType | null;
    measure: Measure;
    mode: GroupPeriod;
    period: number;
    today: number;
    onPeriod: (key: number) => void;
}

export function CompareProgressView({
    groups, base, activities, type, measure, mode, period, today, onPeriod,
}: CompareProgressViewProps) {
    const average = measure === "average";
    const { counted, records, totals } = compareProgressData(groups, activities, type, mode, period);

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
                <MessageCard>Ninguno de los grupos tiene actividad en este periodo.</MessageCard>
            </>
        );
    }

    const rows = progressRows(type, totals, measure);

    const { unit, format, bars, line, sum, share, byType } =
        compareProgressCharts({ groups, activities, type, records, measure, mode, period });

    return (
        <>
            {picker}

            <Card>
                <h2>Diferencias contra el grupo base</h2>
                {records[base].length === 0 && <BaseWarning group={groups[base]} />}
                <CompareTable head={average ? "Promedio por integrante" : "Total del grupo"} groups={groups}
                    base={base} rows={rows}
                    note="% de cambio = (grupo − base) ÷ base. Si la base está en cero se muestra “—”. Solo cuenta lo hecho desde que cada quien entró a su grupo." />
            </Card>

            <Card>
                <h2>Gráficas del progreso</h2>
                <SeriesKeys groups={groups} />
                <ChartLayout>
                    {bars && <div className="compare-wide"><StatChart {...bars} /></div>}
                    {line && <div><StatChart {...line} /></div>}
                    {sum > 0 && (
                        <div>
                            <DonutChart title={`Dona · parte de cada grupo en la suma de ${unit === "km" ? "distancia" : "pasos"}`}
                                data={share} format={format}
                                center={{
                                    value: number(sum, type === "walk" ? 0 : 1), caption: unit,
                                }} />
                        </div>
                    )}
                    {byType.length > 0 && (
                        <div className="compare-wide">
                            <GroupDonuts title="Donas · porcentaje por tipo de actividad en cada grupo">
                                {groups.map((group, index) => (byType[index].every((slice) => slice.count === 0)
                                    ? <EmptyDonut key={group.id} message={`${group.name}: sin actividades.`} />
                                    : <DonutChart key={group.id} title={group.name} data={byType[index]} />))}
                            </GroupDonuts>
                        </div>
                    )}
                </ChartLayout>
            </Card>
        </>
    );
}
