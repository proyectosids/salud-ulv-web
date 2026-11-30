// Media de lo principal de un tipo de actividad. Antes estaba copiado en las
// estadísticas de Ejercicios y en las de un grupo.
import { formatStat, statAttributes, valuesOf } from "../../../../core/application/usecases/activities/activityStatistics";
import { numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import { ACTIVITY_TILES } from "../helpers/options";
import { StatTile } from "./stat-tile";
import { TileGrid } from "./tile-grid";

interface ActivityMeanTilesProps {
    type: ActivityType;
    records: ActivityRecord[];
    raised?: boolean;
    spaced?: boolean;
}

export function ActivityMeanTiles({ type, records, raised, spaced }: ActivityMeanTilesProps) {
    const attributes = statAttributes(type);

    return (
        <TileGrid raised={raised} spaced={spaced}>
            {ACTIVITY_TILES[type].map((id) => {
                const item = attributes.find((attribute) => attribute.id === id)!;
                const { mean } = numericStatistics(valuesOf(records, item));
                return (
                    <StatTile key={id} label={`${item.label}: media`} value={formatStat(item, mean)}
                        // Los pasos son lo único sin unidad.
                        detail={mean == null ? "sin datos" : item.unit || "pasos"} />
                );
            })}
        </TileGrid>
    );
}
