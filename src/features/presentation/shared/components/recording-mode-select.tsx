// "Modo de registro" de la caminata: manual o automático.
import { RECORDING_MODE_OPTIONS } from "../helpers/options";
import { SelectField } from "./select-field";

export function RecordingModeSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <SelectField label="Modo de registro" value={value} options={RECORDING_MODE_OPTIONS}
            onChange={(e) => onChange(e.target.value)} />
    );
}
