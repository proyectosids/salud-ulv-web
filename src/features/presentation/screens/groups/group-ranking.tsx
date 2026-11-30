// UC-501: integrantes ordenados por su aporte, con orden, búsqueda y filtro por valor.
// Usa el listado y la tabla compartidos.
import { useState, type ReactNode } from "react";
import { formatDuration } from "../../../../core/application/usecases/activities/activityColumns";
import { searchRecords } from "../../../../core/application/usecases/activities/filterActivities";
import { formatShare, measureName, type MemberProgress } from "../../../../core/application/usecases/groups/groupProgress";
import { inRange, type ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import type { SortOrder } from "../../../../core/application/usecases/users/filterUsers";
import { fullName, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import type { ActivityType } from "../../../../core/models/activity-record";
import { useKeyedPage } from "../../hooks/page-states";
import { DataTable, type Column } from "../../shared/components/data-table";
import { LinkButton } from "../../shared/components/link-button";
import { ListCard } from "../../shared/components/list-card";
import { SortFields } from "../../shared/components/sort-fields";
import { ValueRangeFields } from "../../shared/components/value-range-fields";
import { paginate } from "../../shared/helpers/pagination";
import { formatContribution } from "./group-plots";

type SortKey = "score" | "userCode" | "name" | "group" | "distance" | "time" | "calories" | "activities";

// Valor con el que se ordena cada opción; null (sin registros) va al final.
const SORT_VALUES: Record<SortKey, (item: MemberProgress) => string | number | null> = {
    score: (item) => (item.activities === 0 ? null : item.total),
    userCode: (item) => item.member.userCode,
    name: (item) => fullName(item.member) || null,
    group: (item) => item.member.groupName,
    distance: (item) => (item.activities === 0 ? null : item.distanceKm),
    time: (item) => (item.activities === 0 ? null : item.durationMs),
    calories: (item) => (item.activities === 0 ? null : item.calories),
    activities: (item) => item.activities,
};

// Valores por los que se puede filtrar, en las unidades que se muestran.
const RANGE_VALUES: Record<string, (item: MemberProgress) => number | null> = {
    score: (item) => (item.activities === 0 ? null : item.total),
    share: (item) => (item.activities === 0 ? null : item.share * 100),
    distance: (item) => (item.activities === 0 ? null : item.distanceKm),
    time: (item) => (item.activities === 0 ? null : item.durationMs / 60_000),
    calories: (item) => (item.activities === 0 ? null : item.calories),
    activities: (item) => item.activities,
};

const number = (value: number, digits: number) =>
    value.toLocaleString("es-MX", { minimumFractionDigits: digits, maximumFractionDigits: digits });

interface GroupRankingProps {
    // Ya ordenado por aporte, con el puesto de cada quien.
    ranking: MemberProgress[];
    type: ActivityType;
    search: string;
    selected: string | null;
    onSelect: (userCode: string) => void;
    // Cambia con el grupo, los filtros o el periodo: se vuelve a la primera página.
    resetKey: string;
}

export function GroupRanking({ ranking, type, search, selected, onSelect, resetKey }: GroupRankingProps) {
    const [sortKey, setSortKey] = useState<SortKey>("score");
    const [order, setOrder] = useState<SortOrder>("desc");
    const [range, setRange] = useState<ValueRange>({ attribute: "score", min: "", max: "" });
    const listKey = [resetKey, search, sortKey, order, range.attribute, range.min, range.max].join("|");
    const [chosenPage, setPage] = useKeyedPage(listKey);

    const walk = type === "walk";
    const measure = measureName(type);
    // En running y ciclismo la distancia ya es el aporte: no se repite.
    const sortOptions: { value: SortKey; label: string }[] = [
        { value: "score", label: "Aporte" },
        { value: "userCode", label: "Matrícula" },
        { value: "name", label: "Nombre" },
        { value: "group", label: "Grupo ULV" },
        ...(walk ? [{ value: "distance" as const, label: "Distancia" }] : []),
        { value: "time", label: "Tiempo" },
        { value: "calories", label: "Calorías" },
        { value: "activities", label: "Actividades" },
    ];
    const rangeOptions = [
        { value: "score", label: walk ? "Pasos" : "Distancia (km)" },
        { value: "share", label: "% del grupo" },
        ...(walk ? [{ value: "distance", label: "Distancia (km)" }] : []),
        { value: "time", label: "Tiempo (min)" },
        { value: "calories", label: "Calorías (kcal)" },
        { value: "activities", label: "Actividades" },
    ];
    // Al cambiar de actividad puede que la opción elegida ya no exista.
    const sorting = sortOptions.some((option) => option.value === sortKey) ? sortKey : "score";
    const filtering = rangeOptions.some((option) => option.value === range.attribute) ? range
        : { attribute: "score", min: "", max: "" };

    const found = new Set(searchRecords(ranking.map((item) => item.member), search).map((member) => member.userCode));
    const direction = order === "asc" ? 1 : -1;
    const results = ranking
        .filter((item) => found.has(item.member.userCode) && inRange(RANGE_VALUES[filtering.attribute](item), filtering))
        .sort((a, b) => {
            const x = SORT_VALUES[sorting](a);
            const y = SORT_VALUES[sorting](b);
            if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
            if (typeof x === "number" && typeof y === "number") return (x - y) * direction;
            return String(x).localeCompare(String(y), "es", { numeric: true }) * direction;
        });

    const { pages, current, rows } = paginate(results, chosenPage);
    // La barra más larga es la del mayor aporte.
    const top = Math.max(...ranking.map((item) => item.share), 0);

    // Las cifras van a la derecha.
    const figure = (id: string, header: string, cell: (item: MemberProgress) => ReactNode): Column<MemberProgress> =>
        ({ id, header, cell, className: "is-figure" });
    const shareCell = (item: MemberProgress) => (item.activities === 0 ? "—" : (
        <span className="share">
            {formatShare(item.share)}
            <svg className="share-track" aria-hidden="true">
                <rect className="bar-fill" height="100%" width={`${top > 0 ? (item.share / top) * 100 : 0}%`} />
            </svg>
        </span>
    ));
    const columns: Column<MemberProgress>[] = [
        { id: "position", header: "Puesto", cell: (item) => <strong>{item.position ?? "—"}</strong> },
        {
            id: "userCode", header: "Matrícula",
            cell: ({ member }) => <LinkButton onClick={() => onSelect(member.userCode)}>{member.userCode}</LinkButton>,
        },
        { id: "name", header: "Nombre completo", wrap: true, cell: ({ member }) => fullName(member) || NO_DATA },
        { id: "group", header: "Grupo ULV", wrap: true, cell: ({ member }) => member.groupName ?? "Sin grupo" },
        figure("score", measure, (item) => (item.activities === 0 ? "Sin registros"
            : <strong>{formatContribution(item.total, type)}</strong>)),
        figure("share", "% del grupo", shareCell),
        ...(walk ? [figure("distance", "Distancia",
            (item) => (item.activities === 0 ? "—" : `${number(item.distanceKm, 2)} km`))] : []),
        figure("time", "Tiempo", (item) => (item.activities === 0 ? "—" : formatDuration(item.durationMs))),
        figure("calories", "Calorías", (item) => (item.activities === 0 ? "—" : `${number(item.calories, 0)} kcal`)),
        figure("activities", "Actividades", (item) => item.activities),
    ];

    return (
        <ListCard title="Integrantes por aporte" page={current} pages={pages} onPage={setPage}
            controls={(
                <>
                    <SortFields options={sortOptions} sortKey={sorting} order={order} onSortKey={setSortKey}
                        onOrder={setOrder} descendingFirst />
                    <ValueRangeFields options={rangeOptions} range={filtering} onChange={setRange} />
                </>
            )}
            empty={results.length === 0 && "Ningún integrante coincide con la búsqueda o el filtro por valor."}
            footer={`${results.length} de ${ranking.length} integrantes · Solo cuenta lo hecho desde que cada quien entró al grupo · Quienes no tienen registros van sin puesto.`}>
            <DataTable columns={columns} rows={rows} rowKey={(item) => item.member.userCode}
                isSelected={(item) => item.member.userCode === selected} />
        </ListCard>
    );
}
