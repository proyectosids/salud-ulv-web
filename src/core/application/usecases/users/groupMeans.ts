// UC-602: promedio de un dato en cada grupo, de mayor a menor (la gráfica de
// barras de Antropometría, Ejercicios y Grupos).
import type { Group } from "../../../models/group";
import { groupBuckets } from "./groupSummary";
import { numericStatistics } from "./userStatistics";

export function groupMeanBars<T extends Parameters<typeof groupBuckets>[0][number]>(
    data: T[], groups: Group[], groupID: number | null, read: (members: T[]) => number[], decimals: number,
) {
    return groupBuckets(data, groups, groupID)
        .flatMap((bucket) => {
            const { mean } = numericStatistics(read(bucket.members as T[]));
            return mean == null ? [] : [{
                key: bucket.key, label: bucket.label, count: Number(mean.toFixed(Math.max(1, decimals))),
            }];
        })
        .sort((a, b) => b.count - a.count);
}
