// Elegir la semana, el mes o el año. Antes estaba en screens/export; ahora
// también lo usa el selector con flechas (period-picker).
import { periodLabel, type PeriodMode } from "../../../../core/application/usecases/users/userPeriods";
import { SelectField } from "./select-field";

interface PeriodSelectProps {
    mode: PeriodMode;
    value: number;
    choices: number[];
    onChange: (key: number) => void;
}

export function PeriodSelect({ mode, value, choices, onChange }: PeriodSelectProps) {
    // El periodo recibido se muestra aunque ya no tenga datos.
    const keys = choices.includes(value) ? choices : [value, ...choices];
    return (
        <SelectField label={mode === "week" ? "Semana" : mode === "month" ? "Mes" : "Año"} value={String(value)}
            options={keys.map((key) => ({ value: String(key), label: periodLabel(key, mode) }))}
            onChange={(e) => onChange(Number(e.target.value))} />
    );
}
