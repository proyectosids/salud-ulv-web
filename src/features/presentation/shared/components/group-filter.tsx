// Filtro de grupo según el organigrama, de dos formas: buscándolo por nombre o
// en cascada (vicerrectoría o dirección, departamento y área o escuela).
import { useState, type KeyboardEvent } from "react";
import type { Group } from "../../../../core/models/group";
import { groupPath, searchGroups, subgroups, topLevel } from "../../../../core/application/usecases/users/groupSummary";
import { LinkButton } from "./link-button";
import { SelectField } from "./select-field";
import { TextField } from "./text-field";
import "./components.css";

// Árbol de grupos, grupo elegido y aviso de cambio.
interface GroupFilterProps {
    groups: Group[] | null;
    /** Grupo elegido más específico; null = todos. */
    value: number | null;
    onChange: (groupID: number | null) => void;
}

// Los tres selectores en cascada.
const LEVELS = [
    { label: "Vicerrectoría o dirección", all: "Todas" },
    { label: "Departamento", all: "Todos" },
    { label: "Área o escuela", all: "Todas" },
];

// Resultados visibles a la vez.
const MAX_MATCHES = 8;

export function GroupFilter({ groups, value, onChange }: GroupFilterProps) {
    // Texto buscado, ruta del grupo elegido y coincidencias.
    const [search, setSearch] = useState("");
    const path = groups ? groupPath(groups, value) : [];
    const matches = groups ? searchGroups(groups, search) : [];

    // Al elegir, los selectores muestran dónde está el grupo.
    const choose = (groupID: number) => {
        onChange(groupID);
        setSearch("");
    };

    // Enter elige el primer resultado y Escape borra lo escrito.
    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter" && matches.length > 0) {
            event.preventDefault();
            choose(matches[0].groupID);
        }
        if (event.key === "Escape") setSearch("");
    };

    return (
        <fieldset className="group-filter">
            <legend>Grupo</legend>

            {/* Buscador: la lista de resultados aparece al escribir. */}
            <div className="group-search">
                <TextField label="Buscar grupo" type="search" autoComplete="off" disabled={groups == null}
                    value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={onKeyDown} />

                {search.trim() !== "" && (matches.length === 0 ? (
                    <p role="status">No existe un grupo con ese nombre.</p>
                ) : (
                    <>
                        <ul className="group-matches">
                            {matches.slice(0, MAX_MATCHES).map((match) => (
                                <li key={match.groupID}>
                                    <button type="button" onClick={() => choose(match.groupID)}>
                                        <strong>{match.name}</strong>
                                        {match.path.length > 0 && <span>{match.path.join(" › ")}</span>}
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <p role="status">
                            {matches.length > MAX_MATCHES
                                ? `Se muestran ${MAX_MATCHES} de ${matches.length} grupos; escribe más para acotar.`
                                : `${matches.length} ${matches.length === 1 ? "grupo encontrado" : "grupos encontrados"}.`}
                        </p>
                    </>
                ))}
            </div>

            {/* Cada selector muestra los subgrupos del elegido en el anterior. */}
            {LEVELS.map((level, index) => {
                const parent = path[index - 1];
                const choices = !groups ? []
                    : index === 0 ? topLevel(groups)
                    : parent === undefined ? [] : subgroups(groups, parent);

                return (
                    <SelectField key={level.label} label={level.label}
                        value={path[index] ?? ""}
                        disabled={choices.length === 0}
                        // "Todos" deja filtrando por el nivel de arriba.
                        onChange={(e) => onChange(e.target.value === "" ? parent ?? null : Number(e.target.value))}
                        options={[{ value: "", label: level.all },
                            ...choices.map((group) => ({ value: String(group.groupID), label: group.name }))]} />
                );
            })}
            {/* Vuelve a ver todos los grupos. */}
            {value != null && (
                <LinkButton className="filter-clear" onClick={() => onChange(null)}>
                    Quitar filtro de grupo
                </LinkButton>
            )}
        </fieldset>
    );
}
