import { useId, type SelectHTMLAttributes } from "react";
import "./components.css";

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id" | "className"> & {
    label: string;
    // `group` agrupa las opciones bajo un encabezado (chi cuadrada).
    options: { value: string; label: string; group?: string }[];
};

// Lista desplegable con su etiqueta.
export function SelectField({ label, options, ...select }: SelectFieldProps) {
    const id = useId();
    const groups = [...new Set(options.map((option) => option.group))];
    const items = (group: string | undefined) => options
        .filter((option) => option.group === group)
        .map((option) => <option key={option.value} value={option.value}>{option.label}</option>);

    return (
        <div className="field">
            <label htmlFor={id}>{label}</label>
            <div className="field-box">
                <select id={id} {...select}>
                    {groups.map((group) => group == null ? items(group)
                        : <optgroup key={group} label={group}>{items(group)}</optgroup>)}
                </select>
            </div>
        </div>
    );
}
