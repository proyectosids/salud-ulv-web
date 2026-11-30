// UC-602: gráficas que se pueden exportar de Usuarios (las de su pantalla).
import { countByGroup } from "../../../../core/application/usecases/users/groupSummary";
import { registrationsByMonth } from "../../../../core/application/usecases/users/userStatistics";
import type { Group } from "../../../../core/models/group";
import type { UserRecord } from "../../../../core/models/user-record";
import { agePlot, CHARTS, donutData, registrationsPlot, type Attribute, type ChartKind } from "../users/statistics-charts";
import { chartTypes, TYPE_LABELS, type ChartCatalog } from "./chart-catalog";

const TITLES: Record<Attribute, string> = { age: "Edad (años)", registrations: "Registros por mes" };

// `users` ya viene filtrado; `allUsers` mantiene el color de cada grupo.
export function usersCatalog(
    users: UserRecord[], allUsers: UserRecord[], groups: Group[] | null, groupID: number | null,
): ChartCatalog {
    return {
        types: chartTypes("bar", "donut", "histogram", "line", "normality", "regression"),
        series: [
            { id: "groups", label: "Usuarios por grupo" },
            { id: "age", label: "Edad" },
            { id: "registrations", label: "Registros por mes" },
        ],
        initialSeries: ["groups", "age", "registrations"],
        build: (type, series) => {
            if (users.length === 0) return null;
            if (series === "groups") {
                if (groups == null) return null;
                if (type === "bar") {
                    return {
                        kind: "bar", title: "Usuarios por grupo",
                        data: countByGroup(users, groups, groupID).sort((a, b) => b.count - a.count),
                    };
                }
                return type === "donut" ? {
                    kind: "donut", title: "Distribución por grupo", data: donutData(users, allUsers, groups, groupID),
                } : null;
            }

            const attribute = series as Attribute;
            if (!CHARTS[attribute].some((option) => option.value === type)) return null;
            const kind = type as ChartKind;
            const plot = attribute === "age"
                ? agePlot(users.flatMap((user) => (user.age == null ? [] : [user.age])), kind)
                : registrationsPlot(registrationsByMonth(users), kind);
            return plot && {
                kind: "plot", ...plot,
                title: `${TYPE_LABELS[type as keyof typeof TYPE_LABELS]} · ${TITLES[attribute]}`,
            };
        },
    };
}
