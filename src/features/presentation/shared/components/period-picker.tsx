// UC-501: semana, mes o año elegido, con flechas. Antes estaba en
// screens/groups y la página de un usuario tenía su propia copia.
import { shiftPeriod, type PeriodMode } from "../../../../core/application/usecases/users/userPeriods";
import { Card } from "./card";
import { PeriodSelect } from "./period-select";
import "./layout.css";

interface PeriodPickerProps {
    mode: PeriodMode;
    value: number;
    // Periodos con datos, el más nuevo primero.
    choices: number[];
    onChange: (key: number) => void;
    // Cuántos datos hay en el periodo elegido.
    summary: string;
}

export function PeriodPicker({ mode, value, choices, onChange, summary }: PeriodPickerProps) {
    // El elegido siempre aparece, aunque no tenga datos.
    const keys = choices.includes(value) ? choices : [...choices, value].sort((a, b) => b - a);

    return (
        <Card>
            <div className="period-picker">
                <button type="button" aria-label="Periodo anterior" disabled={value <= keys[keys.length - 1]}
                    onClick={() => onChange(shiftPeriod(value, mode, -1))}>
                    &lt;
                </button>
                <PeriodSelect mode={mode} value={value} choices={keys} onChange={onChange} />
                <button type="button" aria-label="Periodo siguiente" disabled={value >= keys[0]}
                    onClick={() => onChange(shiftPeriod(value, mode, 1))}>
                    &gt;
                </button>
                <p>{summary}</p>
            </div>
        </Card>
    );
}
