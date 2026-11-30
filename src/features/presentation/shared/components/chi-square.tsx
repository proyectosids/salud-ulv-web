// Resultado de la prueba de chi cuadrada: tabla cruzada, cifras, lo que se puede
// concluir y la explicación de la prueba.
import {
    chiSquare, P_RANGES, rangeIndex, SIGNIFICANCE, STRENGTH_RANGES, type CrossTable,
} from "../../../../core/application/usecases/statistics/chiSquare";
import { StatisticsTable } from "./statistics-table";
import "./components.css";

// "e" delante de una palabra que empieza con sonido i.
const and = (next: string) => (/^h?i/i.test(next) ? "e" : "y");

const formatP = (p: number) => {
    if (p < 0.001) return "< 0.001";
    // Muy cerca del límite se muestra un decimal más para que no parezca igual.
    return p.toFixed(Math.abs(p - SIGNIFICANCE) < 0.0005 ? 4 : 3);
};

function CrossTableView({ table, expected, caption, rowLabel }: {
    table: CrossTable;
    expected: number[][];
    caption: string;
    rowLabel: string;
}) {
    return (
        <div className="table-scroll">
            <table className="data-table is-numeric chi-table">
                <caption>{caption}</caption>
                <thead>
                    <tr>
                        <th scope="col">{rowLabel}</th>
                        {table.columns.map((column) => <th key={column} scope="col">{column}</th>)}
                        <th scope="col">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {table.rows.map((row, i) => (
                        <tr key={row}>
                            <th scope="row">{row}</th>
                            {table.columns.map((column, j) => (
                                <td key={column}>
                                    <strong>{table.counts[i][j]}</strong>
                                    <small>
                                        {Math.round((table.counts[i][j] * 100) / table.rowTotals[i])} % · esperado{" "}
                                        {expected[i][j].toFixed(1)}
                                    </small>
                                </td>
                            ))}
                            <td><strong>{table.rowTotals[i]}</strong></td>
                        </tr>
                    ))}
                    <tr className="chi-total">
                        <th scope="row">Total</th>
                        {table.columnTotals.map((total, j) => <td key={table.columns[j]}>{total}</td>)}
                        <td>{table.total}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}

// Tabla de rangos con la fila del resultado resaltada.
function RangeTable({ caption, head, ranges, current }: {
    caption: string;
    head: [string, string];
    ranges: { range: string; meaning: string }[];
    current: number | null;
}) {
    return (
        <div className="table-scroll">
            <table className="data-table">
                <caption>{caption}</caption>
                <thead>
                    <tr>{head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
                </thead>
                <tbody>
                    {ranges.map((item, index) => (
                        <tr key={item.range} className={index === current ? "is-selected" : undefined}
                            aria-current={index === current ? "true" : undefined}>
                            <td>{item.range}</td>
                            <td>{index === current ? <strong>{item.meaning}</strong> : item.meaning}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

interface ChiSquareProps {
    table: CrossTable;
    // Nombre de las dos variables cruzadas.
    rowLabel: string;
    columnLabel: string;
    // Qué se cuenta: "Personas", "Registros" o "Actividades".
    counted: string;
}

export function ChiSquare({ table, rowLabel, columnLabel, counted }: ChiSquareProps) {
    const result = chiSquare(table);
    const names = `«${rowLabel}» ${and(columnLabel)} «${columnLabel}»`;
    const caption = `Chi cuadrada de independencia: ${rowLabel} ${and(columnLabel)} ${columnLabel}`;
    // Solo se interpreta un resultado confiable.
    const pRange = result?.reliable ? rangeIndex(P_RANGES, result.p) : null;
    const related = result?.reliable ? result.p < SIGNIFICANCE : null;

    return (
        <>
            {result && !result.reliable && (
                <p className="chi-warning" role="status">
                    Pocos datos: {result.small} de {result.cells} casillas esperan menos de 5. El resultado no es confiable.
                </p>
            )}

            {result ? (
                <>
                    <CrossTableView table={table} expected={result.expected} caption={caption} rowLabel={rowLabel} />
                    <StatisticsTable table={{
                        caption: "Resultado",
                        head: ["Prueba", counted, "Chi cuadrada (χ²)", "Grados de libertad", "Valor p",
                            "Fuerza (V de Cramér)", "¿Hay relación?"],
                        rows: [[
                            "Independencia", String(table.total), result.statistic.toFixed(2), String(result.degrees),
                            formatP(result.p),
                            `${result.strength.toFixed(2)} · ${STRENGTH_RANGES[rangeIndex(STRENGTH_RANGES, result.strength)].meaning.toLowerCase()}`,
                            related == null ? "No concluyente" : related ? "Sí" : "No",
                        ]],
                    }} />
                    <p className="chi-verdict">
                        {related == null ? `No se puede concluir si ${names} están relacionados: hay muy pocos datos en la tabla.`
                            : related ? `Con estos datos, ${names} sí están relacionados (p ${result.p < 0.001 ? "< 0.001" : `= ${formatP(result.p)}`}).`
                            : `Con estos datos no hay evidencia de relación entre ${names} (p = ${formatP(result.p)}).`}
                    </p>
                </>
            ) : (
                <p className="chi-empty" role="status">
                    Datos insuficientes: se necesitan al menos dos categorías con datos en las filas y en las columnas.
                </p>
            )}

            <section className="chi-guide">
                <h3>Sobre la prueba</h3>
                <dl>
                    <div>
                        <dt>Prueba</dt>
                        <dd>
                            Chi cuadrada (χ²) de independencia de Pearson, sin corrección de Yates. Compara lo observado en
                            cada casilla con lo esperado si las dos variables no tuvieran relación.
                        </dd>
                    </div>
                    <div>
                        <dt>Cálculo</dt>
                        <dd>
                            χ² = suma de (observado − esperado)² ÷ esperado. Esperado = total de la fila × total de la
                            columna ÷ total. Grados de libertad = (filas − 1) × (columnas − 1).
                        </dd>
                    </div>
                    <div>
                        <dt>Hipótesis</dt>
                        <dd>
                            Nula: las dos variables son independientes. Alternativa: están relacionadas. Se rechaza la nula
                            si p &lt; 0.05 (95 % de confianza).
                        </dd>
                    </div>
                    <div>
                        <dt>Condiciones</dt>
                        <dd>
                            Cada dato debe ser independiente de los demás. Ninguna casilla debe esperar menos de 1 y no más
                            de 1 de cada 5 puede esperar menos de 5; si no se cumple, se muestra «No concluyente».
                        </dd>
                    </div>
                    <div>
                        <dt>Categorías</dt>
                        <dd>
                            Bajo, Medio y Alto dividen los datos filtrados en tres partes de tamaño parecido. Bajo, Normal y
                            Alto usan el rango de referencia según el género. Los datos faltantes no se cuentan.
                        </dd>
                    </div>
                </dl>

                <div className="chi-ranges">
                    <RangeTable caption="Rangos del valor p" head={["Valor p", "Qué indica"]}
                        ranges={P_RANGES} current={pRange} />
                    <RangeTable caption="Fuerza de la relación (V de Cramér, de 0 a 1)" head={["V de Cramér", "Fuerza"]}
                        ranges={STRENGTH_RANGES}
                        current={result?.reliable ? rangeIndex(STRENGTH_RANGES, result.strength) : null} />
                </div>

                <p className="list-count">
                    Una relación no significa que una variable cause la otra. El valor p no mide qué tan grande es la
                    relación: para eso está la V de Cramér.
                </p>
            </section>
        </>
    );
}
