// UC-501: "Filtrar por valor": atributo del listado, mínimo y máximo. Antes
// estaba en screens/groups.
import type { ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import { SelectField } from "./select-field";
import { TextField } from "./text-field";

interface ValueRangeFieldsProps {
    options: { value: string; label: string }[];
    range: ValueRange;
    onChange: (range: ValueRange) => void;
}

export function ValueRangeFields({ options, range, onChange }: ValueRangeFieldsProps) {
    return (
        <>
            <SelectField label="Filtrar por valor" value={range.attribute} options={options}
                // Los límites eran de otro atributo: se borran.
                onChange={(e) => onChange({ attribute: e.target.value, min: "", max: "" })} />
            <TextField label="Mínimo" type="number" step="any" value={range.min}
                onChange={(e) => onChange({ ...range, min: e.target.value })} />
            <TextField label="Máximo" type="number" step="any" value={range.max}
                onChange={(e) => onChange({ ...range, max: e.target.value })} />
        </>
    );
}
