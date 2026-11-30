// Con qué datos se calculan las estadísticas: el último de cada persona o todos.
// Los textos salen de `of`; antes cada pantalla los volvía a escribir.
import { SCOPE_LABELS } from "../helpers/options";
import { SegmentedControl } from "./segmented-control";
import "./components.css";

export type RecordScope = "latest" | "all";

interface ScopeControlProps {
    value: RecordScope;
    onChange: (value: RecordScope) => void;
    // Registros antropométricos o actividades.
    of: keyof typeof SCOPE_LABELS;
}

export function ScopeControl({ value, onChange, of }: ScopeControlProps) {
    const labels = SCOPE_LABELS[of];

    return (
        <div className="scope-control">
            <span>Datos a usar</span>
            <SegmentedControl label="Datos a usar" value={value} onChange={onChange}
                options={[{ value: "latest", label: labels.latest }, { value: "all", label: labels.all }]} />
        </div>
    );
}
