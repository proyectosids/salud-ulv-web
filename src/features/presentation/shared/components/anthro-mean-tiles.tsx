// Media de cada medición antropométrica. Antes estaba copiado en las
// estadísticas de Antropometría y en las de un grupo.
import { FIELDS, formatValue, valuesOf } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { numericStatistics } from "../../../../core/application/usecases/users/userStatistics";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import { StatTile } from "./stat-tile";
import { TileGrid } from "./tile-grid";

const TILES = FIELDS.filter((field) => field.id !== "fatMass");

interface AnthroMeanTilesProps {
    records: Anthropometric[];
    raised?: boolean;
    spaced?: boolean;
}

export function AnthroMeanTiles({ records, raised, spaced }: AnthroMeanTilesProps) {
    return (
        <TileGrid raised={raised} spaced={spaced}>
            {TILES.map((field) => {
                const { mean } = numericStatistics(valuesOf(records, field.id));
                return (
                    <StatTile key={field.id} label={`${field.label}: media`}
                        value={formatValue(mean, field.decimals, "—")}
                        detail={mean == null ? "sin datos" : field.unit || "sin unidad"} />
                );
            })}
        </TileGrid>
    );
}
