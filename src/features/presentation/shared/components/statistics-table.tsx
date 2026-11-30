// Tabla de estadísticas: la primera celda de cada fila es su nombre y el resto,
// cifras. La usan Antropometría y Ejercicios.
import "./components.css";

export interface StatisticsTableData {
    caption: string;
    head: string[];
    rows: string[][];
    note?: string;
}

export function StatisticsTable({ table }: { table: StatisticsTableData }) {
    return (
        <>
            <div className="table-scroll">
                <table className="data-table is-numeric">
                    <caption>{table.caption}</caption>
                    <thead>
                        <tr>{table.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
                    </thead>
                    <tbody>
                        {table.rows.map(([label, ...cells]) => (
                            <tr key={label}>
                                <th scope="row">{label}</th>
                                {cells.map((cell, index) => <td key={table.head[index + 1]}>{cell}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {table.note && <p className="list-count">{table.note}</p>}
        </>
    );
}
