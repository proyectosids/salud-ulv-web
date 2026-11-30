// Búsqueda por matrícula o nombre, tipo de miembro y género. Los usan Usuarios,
// Antropometría, Ejercicios, Grupos y la exportación.
import type { ReactNode } from "react";
import { GENDER_OPTIONS, MEMBER_TYPE_OPTIONS } from "../helpers/options";
import { FieldGrid } from "./field-grid";
import { SelectField } from "./select-field";
import { TextField } from "./text-field";

export interface PersonFilterValues {
    search?: string;
    memberType: string;
    gender: string;
}

interface PersonFiltersProps {
    values: PersonFilterValues;
    // Solo recibe lo que cambió.
    onChange: (changed: Partial<PersonFilterValues>) => void;
    // false: sin la búsqueda.
    withSearch?: boolean;
    // Campos propios de la pantalla, antes y después de los comunes.
    before?: ReactNode;
    children?: ReactNode;
    // false: la comparación y la vista de un grupo no son una búsqueda.
    searchRole?: boolean;
    className?: string;
}

export function PersonFilters({
    values, onChange, withSearch = true, before, children, searchRole = true, className,
}: PersonFiltersProps) {
    return (
        // "person-filters": en el celular van en dos columnas.
        <FieldGrid search={searchRole} className={className ? `person-filters ${className}` : "person-filters"}>
            {before}
            {withSearch && (
                <TextField label="Matrícula o nombre" type="search" value={values.search ?? ""}
                    onChange={(e) => onChange({ search: e.target.value })} />
            )}
            <SelectField label="Tipo de miembro" value={values.memberType} options={MEMBER_TYPE_OPTIONS}
                onChange={(e) => onChange({ memberType: e.target.value })} />
            <SelectField label="Género" value={values.gender} options={GENDER_OPTIONS}
                onChange={(e) => onChange({ gender: e.target.value })} />
            {children}
        </FieldGrid>
    );
}
