// Tabla de un listado: columnas con su encabezado y cómo escribir cada celda.
// Reemplaza las tablas armadas a mano en cada pantalla.
import type { ReactNode } from "react";
import "./table.css";

export interface Column<T> {
    id: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    // Estilo de la celda y su encabezado (p. ej. "is-figure" para cifras).
    className?: string;
    // El texto puede bajar de línea (nombres y grupos).
    wrap?: boolean;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    rows: T[];
    // Identificador único de cada fila.
    rowKey: (row: T, index: number) => string | number;
    isSelected?: (row: T) => boolean;
    className?: string;
}

// Se desplaza de lado dentro de su caja si no cabe.
export function DataTable<T>({ columns, rows, rowKey, isSelected, className }: DataTableProps<T>) {
    const cellClass = (column: Column<T>) =>
        [column.className ?? "", column.wrap ? "is-wrap" : ""].filter(Boolean).join(" ") || undefined;

    return (
        <div className="table-scroll">
            <table className={className ? `data-table ${className}` : "data-table"}>
                <thead>
                    <tr>
                        {columns.map((column) => (
                            <th key={column.id} scope="col" className={column.className}>{column.header}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => (
                        <tr key={rowKey(row, index)} className={isSelected?.(row) ? "is-selected" : undefined}>
                            {columns.map((column) => (
                                <td key={column.id} className={cellClass(column)}>{column.cell(row)}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
