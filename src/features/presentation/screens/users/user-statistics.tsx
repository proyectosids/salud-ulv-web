// Gráficas y estadísticas (organización de la pantalla admin de la app).
// Básicas siempre visibles en recuadros; las avanzadas se muestran con un botón.
import { useState } from "react";
// UC-602: las gráficas se arman en statistics-charts.ts (las usa la exportación).
import type { Group } from "../../../../core/models/group";
import type { UserRecord } from "../../../../core/models/user-record";
import { countByGroup } from "../../../../core/application/usecases/users/groupSummary";
import { ageStatistics, attributeCounts } from "../../../../core/application/usecases/users/userStatistics";
import { genderLabel, memberTypeLabel } from "../../../../core/application/usecases/users/userLabels";
import { AlertMessage } from "../../shared/components/alert-message";
import { BarChart } from "../../shared/components/bar-chart";
import { Card } from "../../shared/components/card";
import { DonutChart } from "../../shared/components/donut-chart";
import { Button } from "../../shared/components/button";
import { StatTile } from "../../shared/components/stat-tile";
import { TileGrid } from "../../shared/components/tile-grid";
import { AdvancedCharts } from "./advanced-charts";
import { donutData } from "./statistics-charts";

interface UserStatisticsProps {
    /** Ya filtrados por grupo, tipo y género. */
    users: UserRecord[];
    allUsers: UserRecord[];
    groups: Group[] | null;
    groupID: number | null;
    groupsError: string | null;
}

// Número con un decimal, o un guion si no hay dato.
const format = (value: number | null) =>
    value == null ? "—" : value.toLocaleString("es-MX", { maximumFractionDigits: 1 });

// Sección de gráficas y tablas.
export function UserStatistics({ users, allUsers, groups, groupID, groupsError }: UserStatisticsProps) {
    // El administrador decide si ve las estadísticas avanzadas.
    const [advanced, setAdvanced] = useState(false);
    const selected = groups?.find((group) => group.groupID === groupID);
    const ages = ageStatistics(users);
    // Recuadros básicos de cantidad: cuántos son y qué porcentaje del total filtrado.
    const shares = [
        { label: "Estudiantes", count: users.filter((user) => memberTypeLabel(user) === "Estudiante").length },
        { label: "Empleados", count: users.filter((user) => memberTypeLabel(user) === "Empleado").length },
        { label: "Femenino", count: users.filter((user) => genderLabel(user) === "Femenino").length },
        { label: "Masculino", count: users.filter((user) => genderLabel(user) === "Masculino").length },
    ];
    // Columnas de la tabla de edad: todos, por género y por tipo.
    const columns = [
        { label: "Todos", stats: ages },
        { label: "Femenino", stats: ageStatistics(users.filter((user) => genderLabel(user) === "Femenino")) },
        { label: "Masculino", stats: ageStatistics(users.filter((user) => genderLabel(user) === "Masculino")) },
        { label: "Estudiantes", stats: ageStatistics(users.filter((user) => memberTypeLabel(user) === "Estudiante")) },
        { label: "Empleados", stats: ageStatistics(users.filter((user) => memberTypeLabel(user) === "Empleado")) },
    ];
    // Filas de la tabla de atributos, agrupadas por atributo.
    const counts = attributeCounts(users);
    const attributes = [...new Set(counts.map((item) => item.attribute))];
    // Filas de la tabla de edad: etiqueta y dato que muestra.
    const rows = [
        ["Usuarios con edad", "count"], ["Media", "mean"], ["Mediana", "median"],
        ["Desviación estándar", "deviation"], ["Máximo", "max"], ["Mínimo", "min"], ["Rango", "range"],
    ] as const;

    return (
        <Card>
            <h2>Gráficas y estadísticas</h2>

            {users.length === 0 ? (
                <p>No hay datos para graficar con los filtros elegidos.</p>
            ) : (
                <>
                    <p>{users.length} usuarios{selected ? ` de ${selected.name}` : ""}, según los filtros.</p>

                    {groups == null ? (
                        <AlertMessage message={`No se pudieron graficar los grupos. ${groupsError ?? ""}`} />
                    ) : (
                        <div className="charts-row">
                            <BarChart title="Usuarios por grupo"
                                data={countByGroup(users, groups, groupID).sort((a, b) => b.count - a.count)} />
                            <DonutChart title="Distribución por grupo"
                                data={donutData(users, allUsers, groups, groupID)} />
                        </div>
                    )}

                    {/* Estadísticas básicas. */}
                    <TileGrid spaced>
                        <StatTile label="Media de edad" value={format(ages.mean)} />
                        <StatTile label="Mediana de edad" value={format(ages.median)} />
                        {shares.map((item) => (
                            <StatTile key={item.label} label={item.label} value={String(item.count)}
                                detail={`${format((item.count * 100) / users.length)}% de los usuarios`} />
                        ))}
                    </TileGrid>

                    <div>
                        <Button aria-expanded={advanced} onClick={() => setAdvanced((value) => !value)}>
                            {advanced ? "Ocultar estadísticas avanzadas" : "Ver estadísticas avanzadas"}
                        </Button>
                    </div>

                    {advanced && (
                        <div className="advanced">
                            {/* Gráficas configurables, como en la app. */}
                            <AdvancedCharts users={users} />

                            {/* Detalle de la edad: todos, por género y por tipo. */}
                            <div className="table-scroll">
                                <table className="data-table is-numeric">
                                    <caption>Edad (años)</caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Estadística</th>
                                            {columns.map((column) => <th key={column.label} scope="col">{column.label}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map(([label, key]) => (
                                            <tr key={key}>
                                                <th scope="row">{label}</th>
                                                {columns.map((column) => <td key={column.label}>{format(column.stats[key])}</td>)}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Cuántos usuarios hay en cada valor de cada atributo. */}
                            <div className="table-scroll">
                                <table className="data-table is-numeric attribute-table">
                                    <caption>Atributos de los usuarios</caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Atributo</th>
                                            <th scope="col" className="is-text">Valor</th>
                                            <th scope="col">Usuarios</th>
                                            <th scope="col">Porcentaje</th>
                                        </tr>
                                    </thead>
                                    {attributes.map((attribute) => (
                                        <tbody key={attribute}>
                                            {counts.filter((item) => item.attribute === attribute).map((item, index, values) => (
                                                <tr key={item.value}>
                                                    {index === 0 && <th scope="rowgroup" rowSpan={values.length}>{attribute}</th>}
                                                    <td className="is-text">{item.value}</td>
                                                    <td>{item.count}</td>
                                                    <td>{format(item.percentage)}%</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    ))}
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}
        </Card>
    );
}
