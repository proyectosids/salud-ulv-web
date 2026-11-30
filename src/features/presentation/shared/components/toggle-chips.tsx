import { LinkButton } from "./link-button";
import "./components.css";

interface ToggleChipsProps {
    title: string;
    options: { id: string; label: string }[];
    selected: ReadonlySet<string>;
    onChange: (selected: ReadonlySet<string>) => void;
}

// Elegir varias opciones: cada una es un botón que se activa o desactiva.
export function ToggleChips({ title, options, selected, onChange }: ToggleChipsProps) {
    const toggle = (id: string) => {
        const next = new Set(selected);
        if (!next.delete(id)) next.add(id);
        onChange(next);
    };
    const all = selected.size === options.length;

    return (
        <fieldset className="chips">
            <legend>{title}</legend>
            <div className="chips-header">
                <span>{selected.size} de {options.length}</span>
                <LinkButton className="chips-all"
                    onClick={() => onChange(new Set(all ? [] : options.map((option) => option.id)))}>
                    {all ? "Quitar todo" : "Seleccionar todo"}
                </LinkButton>
            </div>
            <div className="chips-list">
                {options.map((option) => (
                    <button key={option.id} type="button" className="chip" aria-pressed={selected.has(option.id)}
                        onClick={() => toggle(option.id)}>
                        <span aria-hidden="true">{selected.has(option.id) ? "✓" : "+"}</span> {option.label}
                    </button>
                ))}
            </div>
        </fieldset>
    );
}
