// UC-202: resumen de todos los datos de actividad física y antropometría.
import { ACTIVITY_LABELS, formatActivityDate, formatDuration } from "../../../../core/application/usecases/activities/activityColumns";
import {
    anthroDataset, measureLabel, measureValues,
} from "../../../../core/application/usecases/users/personData";
import { fullDay } from "../../../../core/application/usecases/users/userPeriods";
import { ACTIVITY_TYPES, type ActivityRecord } from "../../../../core/models/activity-record";
import type { UserData } from "../../../../core/models/user-data";
import { Card } from "../../shared/components/card";
import { StatTile } from "../../shared/components/stat-tile";
import { StatisticsTable } from "../../shared/components/statistics-table";
import { TileGrid } from "../../shared/components/tile-grid";
import { rangeStatus } from "./user-tables";

const sum = (records: ActivityRecord[], read: (record: ActivityRecord) => number) =>
    records.reduce((total, record) => total + read(record), 0);

const number = (value: number, digits: number) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// Fecha de la actividad más reciente (la lista no tiene que venir ordenada).
function lastDay(records: ActivityRecord[]): string {
    if (records.length === 0) return "—";
    const latest = records.reduce((a, b) => (Date.parse(b.registeredAt) > Date.parse(a.registeredAt) ? b : a));
    return formatActivityDate(latest.registeredAt).slice(0, 10);
}

export function UserSummary({ data }: { data: UserData }) {
    const all = ACTIVITY_TYPES.flatMap((type) => data.activities[type]);
    const anthro = anthroDataset(data.anthropometrics, data.user.gender);
    const first = anthro.entries[0];
    const last = anthro.entries[anthro.entries.length - 1];

    return (
        <>
            <Card>
                <h2>Resumen de actividad física</h2>
                {all.length === 0 ? <p role="status">Este usuario no tiene actividades registradas.</p> : (
                    <>
                        <TileGrid spaced>
                            <StatTile label="Actividades" value={String(all.length)} detail={`última: ${lastDay(all)}`} />
                            <StatTile label="Distancia total" value={number(sum(all, (r) => r.distance) / 1000, 1)} detail="km" />
                            <StatTile label="Tiempo total" value={number(sum(all, (r) => r.durationMs) / 3_600_000, 1)}
                                detail="horas" />
                            <StatTile label="Calorías totales" value={number(sum(all, (r) => r.caloriesBurned), 0)}
                                detail="kcal" />
                        </TileGrid>
                        <StatisticsTable table={{
                            caption: "Totales por tipo de actividad",
                            head: ["Tipo", "Actividades", "Distancia (km)", "Duración", "Calorías (kcal)", "Última"],
                            rows: ACTIVITY_TYPES.map((type) => {
                                const records = data.activities[type];
                                const empty = records.length === 0;
                                return [
                                    ACTIVITY_LABELS[type], String(records.length),
                                    empty ? "—" : number(sum(records, (r) => r.distance) / 1000, 1),
                                    empty ? "—" : formatDuration(sum(records, (r) => r.durationMs)),
                                    empty ? "—" : number(sum(records, (r) => r.caloriesBurned), 0),
                                    lastDay(records),
                                ];
                            }),
                        }} />
                    </>
                )}
            </Card>

            <Card>
                <h2>Resumen de antropometría</h2>
                {!last ? <p role="status">Este usuario no tiene registros antropométricos.</p> : (
                    <>
                        <p>
                            {anthro.entries.length} {anthro.entries.length === 1 ? "registro" : "registros"}, del
                            {" "}{fullDay(first.day)} al {fullDay(last.day)}. Se muestra el último dato de cada medida
                            y su cambio desde el primero.
                        </p>
                        <TileGrid spaced>
                            {anthro.measures.map((measure, index) => {
                                const values = measureValues(anthro.entries, index);
                                const value = values.length ? values[values.length - 1] : null;
                                const change = values.length > 1 ? value! - values[0] : null;
                                const parts = [
                                    change == null ? null : `${change > 0 ? "+" : ""}${change.toFixed(measure.decimals)}`,
                                    measure.range ? rangeStatus(value, measure.range) : "Sin rango",
                                ];
                                return (
                                    <StatTile key={measure.id} label={measureLabel(measure)} value={measure.format(value)}
                                        detail={value == null ? "sin datos" : parts.filter(Boolean).join(" · ")} />
                                );
                            })}
                        </TileGrid>
                    </>
                )}
            </Card>
        </>
    );
}
