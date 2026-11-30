// UC-502: tabla con una columna por grupo y, junto a los que no son la base, su
// diferencia y porcentaje de cambio.
import { changeFrom } from "../../../../core/application/usecases/groups/compareGroups";
import { percentText, signed, type ComparedGroup } from "./compare-types";

export interface CompareCell {
    // Con el que se calcula el cambio; null = no se compara.
    value: number | null;
    text: string;
    // En pequeño, debajo.
    detail?: string;
}

export interface CompareRow {
    label: string;
    // En el orden de los grupos; null = el grupo no tiene datos.
    cells: (CompareCell | null)[];
    // Cómo se escribe una diferencia sin signo.
    difference?: (value: number) => string;
    // false: la fila no se compara (moda, dirección...).
    compare?: boolean;
}

interface CompareTableProps {
    // Encabezado de la primera columna.
    head: string;
    caption?: string;
    groups: ComparedGroup[];
    // Posición del grupo base.
    base: number;
    rows: CompareRow[];
    // Columnas que acompañan a cada grupo que no es la base.
    showDifference?: boolean;
    showPercent?: boolean;
    note?: string;
}

export function CompareTable({
    head, caption, groups, base, rows, showDifference = true, showPercent = true, note,
}: CompareTableProps) {
    return (
        <>
            <div className="table-scroll">
                <table className="data-table is-numeric compare-table">
                    {caption && <caption>{caption}</caption>}
                    <thead>
                        <tr>
                            <th scope="col">{head}</th>
                            {groups.flatMap((group, index) => [
                                <th key={group.id} scope="col">
                                    <span className={`series-dot series-${group.tone}`} aria-hidden="true" />
                                    {group.name}{index === base && " (base)"}
                                </th>,
                                index !== base && showDifference
                                    ? <th key={`${group.id}-difference`} scope="col">Diferencia</th> : null,
                                index !== base && showPercent
                                    ? <th key={`${group.id}-percent`} scope="col">% de cambio</th> : null,
                            ])}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.label}>
                                <th scope="row">{row.label}</th>
                                {row.cells.flatMap((cell, index) => {
                                    const group = groups[index];
                                    const change = index === base || row.compare === false ? null
                                        : changeFrom(row.cells[base]?.value ?? null, cell?.value ?? null);
                                    return [
                                        <td key={group.id}>
                                            {cell == null ? "Sin datos" : cell.text}
                                            {cell?.detail && <small>{cell.detail}</small>}
                                        </td>,
                                        index !== base && showDifference ? (
                                            <td key={`${group.id}-difference`} className="is-change">
                                                {change == null || !row.difference ? "—"
                                                    : signed(change.difference, row.difference)}
                                            </td>
                                        ) : null,
                                        index !== base && showPercent ? (
                                            <td key={`${group.id}-percent`} className="is-change">
                                                {change == null ? "—" : percentText(change.percent)}
                                            </td>
                                        ) : null,
                                    ];
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {note && <p className="list-count">{note}</p>}
        </>
    );
}

// Aviso de que no hay contra qué comparar.
export function BaseWarning({ group }: { group: ComparedGroup }) {
    return (
        <p role="status">
            El grupo base ({group.name}) no tiene datos, así que no se calculan diferencias. Elige otro como base.
        </p>
    );
}

export function SeriesKeys({ groups }: { groups: ComparedGroup[] }) {
    return (
        <ul className="series-keys">
            {groups.map((group) => (
                <li key={group.id}>
                    <span className={`series-dot series-${group.tone}`} aria-hidden="true" />
                    {group.name}
                </li>
            ))}
        </ul>
    );
}
