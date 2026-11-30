// UC-502: lista de grupos disponibles y elección de 2 o 3, con su grupo base.
import { useState } from "react";
import {
    blockedReason, MAX_GROUPS, MIN_GROUPS, type OrgRow,
} from "../../../../core/application/usecases/groups/compareGroups";
import { normalize } from "../../../../core/application/usecases/users/filterUsers";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { FieldGrid } from "../../shared/components/field-grid";
import { LinkButton } from "../../shared/components/link-button";
import { SelectField } from "../../shared/components/select-field";
import { TextField } from "../../shared/components/text-field";
import { countLabel, TONES } from "./compare-types";

// Un grupo que se puede marcar.
interface Choice {
    id: number;
    name: string;
    members: number;
    // Sangría según el organigrama.
    depth: number;
    // Por qué no se puede agregar (null = sí se puede).
    blocked: string | null;
}

const activityChoices = (
    groups: { id: number; name: string; members: number }[], chosen: number[],
): Choice[] => groups.map((group) => ({
    ...group,
    depth: 0,
    blocked: chosen.includes(group.id) ? null
        : group.members === 0 ? "Sin integrantes"
        : chosen.length >= MAX_GROUPS ? `Ya elegiste ${MAX_GROUPS} grupos` : null,
}));

// `branch` = vicerrectoría o dirección elegida (null = todas).
function ulvChoices(rows: OrgRow[], chosen: number[], search: string, branch: number | null): Choice[] {
    const words = normalize(search).split(/\s+/);
    const inside = branch == null ? null : rows.find((row) => row.group.groupID === branch)?.ids;
    return rows
        .filter((row) => !inside || inside.has(row.group.groupID))
        .filter((row) => words.every((word) => normalize(row.group.name).includes(word)))
        .map((row) => ({
            id: row.group.groupID,
            name: row.group.name,
            members: row.members,
            depth: Math.min(row.depth, 3),
            blocked: blockedReason(row, rows, chosen),
        }));
}

interface CompareSelectProps {
    // null = grupos de actividad (sin organigrama).
    rows: OrgRow[] | null;
    // Con grupos de actividad, los que hay.
    activity: { id: number; name: string; members: number }[];
    chosen: number[];
    // Nombre de cada elegido, en orden.
    names: string[];
    base: number | null;
    onToggle: (id: number) => void;
    onBase: (id: number) => void;
    onCompare: () => void;
}

export function CompareSelect({
    rows, activity, chosen, names, base, onToggle, onBase, onCompare,
}: CompareSelectProps) {
    const [search, setSearch] = useState("");
    const [branch, setBranch] = useState<number | null>(null);
    const choices = rows ? ulvChoices(rows, chosen, search, branch) : activityChoices(activity, chosen);
    const current = base != null && chosen.includes(base) ? base : chosen[0];

    return (
        <div className="compare-pick">
            <div className="compare-pick-list">
                <Card>
                    <h2>Grupos disponibles</h2>
                    {rows && (
                        <FieldGrid>
                            <TextField label="Buscar grupo" type="search" value={search}
                                onChange={(e) => setSearch(e.target.value)} />
                            <SelectField label="Vicerrectoría o dirección" value={branch == null ? "" : String(branch)}
                                onChange={(e) => setBranch(e.target.value === "" ? null : Number(e.target.value))}
                                options={[{ value: "", label: "Todas" }, ...rows.filter((row) => row.depth === 0)
                                    .map((row) => ({ value: String(row.group.groupID), label: row.group.name }))]} />
                        </FieldGrid>
                    )}

                    {choices.length === 0 ? (
                        <p role="status">{rows ? "No existe un grupo con ese nombre." : "No hay grupos de actividad."}</p>
                    ) : (
                        <ul className="compare-list">
                            {choices.map((choice) => (
                                <li key={choice.id} className={`compare-depth-${choice.depth}`}>
                                    <label>
                                        <input type="checkbox" checked={chosen.includes(choice.id)}
                                            disabled={choice.blocked != null} onChange={() => onToggle(choice.id)} />
                                        <span>
                                            {choice.name}
                                            {choice.blocked && <small>{choice.blocked}</small>}
                                        </span>
                                    </label>
                                    <small>{countLabel(choice.members, "integrante", "integrantes")}</small>
                                </li>
                            ))}
                        </ul>
                    )}
                    {rows && (
                        <p className="list-count">
                            La lista sigue el organigrama. Un grupo incluye a sus subáreas, así que no se puede comparar
                            contra uno que está dentro de él.
                        </p>
                    )}
                </Card>
            </div>

            <aside className="compare-pick-chosen" aria-label="Grupos elegidos">
                <Card>
                    <h2>Tu comparación</h2>
                    <p className="list-count" role="status">
                        {chosen.length} de {MAX_GROUPS} elegidos · mínimo {MIN_GROUPS}
                    </p>
                    {chosen.map((id, index) => (
                        <div key={id} className="compare-slot">
                            <strong>
                                <span className={`series-dot series-${TONES[index]}`} aria-hidden="true" />
                                {names[index]}
                            </strong>
                            <label>
                                <input type="radio" name="compare-base" checked={id === current}
                                    onChange={() => onBase(id)} /> Grupo base
                            </label>
                            <LinkButton onClick={() => onToggle(id)} aria-label={`Quitar ${names[index]}`}>
                                Quitar
                            </LinkButton>
                        </div>
                    ))}
                    <p className="list-count">Las diferencias y porcentajes se calculan contra el grupo base.</p>
                    <Button fullWidth disabled={chosen.length < MIN_GROUPS} onClick={onCompare}>Comparar</Button>
                    {chosen.length < MIN_GROUPS && (
                        <p className="list-count">Elige al menos dos grupos para comparar.</p>
                    )}
                </Card>
            </aside>
        </div>
    );
}
