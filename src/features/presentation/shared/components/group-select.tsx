// Elegir un "Grupo ULV" en una sola lista (exportación).
import type { Group } from "../../../../core/models/group";
import { groupOptions } from "../helpers/group-options";
import { SelectField } from "./select-field";

interface GroupSelectProps {
    groups: Group[] | null;
    value: number | null;
    onChange: (groupID: number | null) => void;
    // Texto de la opción sin grupo.
    allLabel?: string;
}

export function GroupSelect({ groups, value, onChange, allLabel }: GroupSelectProps) {
    const options = groupOptions(groups ?? []);

    return (
        <SelectField label="Grupo ULV" value={value ?? ""} disabled={groups == null}
            onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
            options={allLabel
                ? options.map((option) => (option.value === "" ? { ...option, label: allLabel } : option))
                : options} />
    );
}
