// UC-501: progreso del grupo en una actividad: sumas, gráficas, aporte por área o
// por integrante, porcentaje por tipo y listado ordenado por aporte.
// Usa el periodo, los recuadros y la rejilla de gráficas compartidos.
import { activityDay, type GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { formatShare, measureUnit } from "../../../../core/application/usecases/groups/groupProgress";
import { periodChoices } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Group } from "../../../../core/models/group";
import type { GroupMember } from "../../../../core/models/group-membership";
import { Card } from "../../shared/components/card";
import { ChartLayout } from "../../shared/components/chart-grid";
import { DonutChart } from "../../shared/components/donut-chart";
import { MessageCard } from "../../shared/components/empty-state";
import { PeriodPicker } from "../../shared/components/period-picker";
import { StatChart } from "../../shared/components/stat-chart";
import { StatTile } from "../../shared/components/stat-tile";
import { TileGrid } from "../../shared/components/tile-grid";
import { UserDetail } from "../../shared/components/user-detail";
// UC-602: las gráficas se arman en group-charts.ts (las usa la exportación).
import { groupProgressCharts } from "./group-charts";
import { compactNumber, formatContribution } from "./group-plots";
import { GroupRanking } from "./group-ranking";
import { sinceRow } from "./member-rows";

const NOUNS: Record<ActivityType, [string, string]> = {
    walk: ["caminata", "caminatas"],
    running: ["carrera", "carreras"],
    cycling: ["recorrido", "recorridos"],
};

const PERIOD_TEXT: Record<GroupPeriod, string> =
    { week: "en la semana", month: "en el mes", year: "en el año", all: "en total" };

const number = (value: number, digits = 0) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// "168:25" (horas y minutos).
const hoursMinutes = (milliseconds: number) => {
    const minutes = Math.round(milliseconds / 60_000);
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};

interface GroupProgressViewProps {
    // Integrantes que cumplen los filtros.
    members: GroupMember[];
    activities: Record<ActivityType, ActivityRecord[]>;
    type: ActivityType;
    mode: GroupPeriod;
    period: number;
    today: number;
    onPeriod: (key: number) => void;
    groups: Group[];
    // Grupo ULV elegido (null = toda la universidad).
    groupID: number | null;
    isActivityGroup: boolean;
    search: string;
    resetKey: string;
    selected: string | null;
    onSelect: (userCode: string | null) => void;
    onView: (userCode: string) => void;
}

export function GroupProgressView({
    members, activities, type, mode, period, today, onPeriod, groups, groupID, isActivityGroup, search, resetKey,
    selected, onSelect, onView,
}: GroupProgressViewProps) {
    const {
        counted, records, ranking, effort, bars, contributionTitle, contributionData, byType, hasTypes,
    } = groupProgressCharts({ members, activities, type, mode, period, groups, groupID, isActivityGroup });
    const active = ranking.filter((item) => item.activities > 0).length;
    const [noun, nouns] = NOUNS[type];

    const days = counted.map(activityDay);
    const detail = ranking.find((item) => item.member.userCode === selected);

    return (
        <>
            {mode !== "all" && (
                <PeriodPicker mode={mode} value={period} onChange={onPeriod}
                    choices={periodChoices(days.length > 0 ? days : [today], today, mode)}
                    summary={`${records.length} ${records.length === 1 ? noun : nouns}`} />
            )}

            {records.length === 0 ? (
                <MessageCard>Todavía no hay actividad en este periodo.</MessageCard>
            ) : (
                <TileGrid raised>
                    {type === "walk" ? (
                        <>
                            <StatTile label="Pasos del grupo" value={number(effort.total)}
                                detail={`${number(effort.total / effort.activities)} por ${noun}`} />
                            <StatTile label="Distancia" value={number(effort.distanceKm, 1)} detail="km" />
                        </>
                    ) : (
                        <StatTile label="Distancia del grupo" value={number(effort.distanceKm, 1)}
                            detail={`km · ${number(effort.distanceKm / effort.activities, 1)} por ${noun}`} />
                    )}
                    <StatTile label="Tiempo" value={hoursMinutes(effort.durationMs)} detail="horas : minutos" />
                    <StatTile label="Calorías" value={number(effort.calories)} detail="kcal" />
                    <StatTile label={nouns.charAt(0).toUpperCase() + nouns.slice(1)} value={number(effort.activities)}
                        detail={PERIOD_TEXT[mode]} />
                    <StatTile label="Con actividad" value={`${active} de ${members.length}`}
                        detail={`${number((active * 100) / members.length)} % de los integrantes`} />
                </TileGrid>
            )}

            {(bars || effort.total > 0 || hasTypes) && (
                <Card>
                    <h2>Gráficas del progreso</h2>
                    <ChartLayout>
                        {bars && <div><StatChart {...bars} /></div>}
                        {effort.total > 0 && (
                            <div>
                                <DonutChart title={contributionTitle} data={contributionData}
                                    format={(value) => formatContribution(value, type)}
                                    center={{ value: compactNumber(effort.total, type), caption: measureUnit(type) }} />
                            </div>
                        )}
                        {hasTypes && (
                            <div><DonutChart title="Dona · porcentaje por tipo de actividad" data={byType} /></div>
                        )}
                    </ChartLayout>
                </Card>
            )}

            <div className="list-layout">
                <GroupRanking ranking={ranking} type={type} search={search} selected={selected}
                    onSelect={onSelect} resetKey={resetKey} />

                {/* Vista previa del integrante, con su aporte. */}
                {detail && (
                    <UserDetail user={detail.member} onClose={() => onSelect(null)}
                        onView={() => onView(detail.member.userCode)}
                        extraRows={[
                            ["Puesto", detail.position == null ? "Sin registros en el periodo"
                                : `${detail.position} de ${ranking.length}`],
                            sinceRow(detail.member),
                        ]}>
                        {effort.total > 0 && (
                            <DonutChart title={`Aporte ${PERIOD_TEXT[mode]}`}
                                format={(value) => formatContribution(value, type)}
                                center={{ value: formatShare(detail.share), caption: "del grupo" }}
                                data={[
                                    { key: "mine", label: type === "walk" ? "Sus pasos" : "Su distancia", count: detail.total, tone: "4" },
                                    { key: "rest", label: "Resto del grupo", count: Math.max(0, effort.total - detail.total), tone: "1" },
                                ]} />
                        )}
                    </UserDetail>
                )}
            </div>
        </>
    );
}
