// "Estadísticas avanzadas": el selector del tipo y, debajo, su tabla o la prueba
// de chi cuadrada con sus filas y columnas. La usan Antropometría, Ejercicios,
// Grupos y la página de un usuario.
import { useState, type ReactNode } from "react";
import { crossTable, type CategoryVariable } from "../../../../core/application/usecases/statistics/chiSquare";
import { ChiSquare } from "./chi-square";
import { FieldGrid } from "./field-grid";
import { SelectField } from "./select-field";
import { StatisticsTable, type StatisticsTableData } from "./statistics-table";
import "./components.css";

interface AdvancedStatisticsProps<T> {
    // Selector del tipo de estadística.
    selector: ReactNode;
    // La tabla del tipo elegido; null = chi cuadrada.
    table: StatisticsTableData | null;
    // Lo que sigue solo se usa en chi cuadrada.
    records: T[];
    variables: CategoryVariable<T>[];
    // Filas y columnas al abrir.
    initial: [string, string];
    // Qué se cuenta: "Personas", "Registros" o "Actividades".
    counted: string;
    // Aviso sobre los datos (p. ej. varias actividades por persona).
    warning?: string;
}

export function AdvancedStatistics<T>({
    selector, table, records, variables, initial, counted, warning,
}: AdvancedStatisticsProps<T>) {
    const [rowID, setRowID] = useState(initial[0]);
    const [columnID, setColumnID] = useState(initial[1]);

    const find = (id: string) => variables.find((item) => item.id === id);
    // Si lo elegido no existe aquí (otro tipo de actividad), se toma otro.
    const row = find(rowID) ?? find(initial[0]) ?? variables[0];
    // Nunca se cruza una variable consigo misma.
    const column = [columnID, initial[1], initial[0]].map(find).find((item) => item && item !== row)
        ?? variables.find((item) => item !== row)!;
    const options = variables.map((item) => ({ value: item.id, label: item.option, group: item.group }));

    return (
        <>
            <FieldGrid spaced>
                {selector}
                {table == null && (
                    <>
                        <SelectField label="Filas" value={row.id} options={options}
                            onChange={(e) => setRowID(e.target.value)} />
                        <SelectField label="Columnas" value={column.id}
                            options={options.filter((option) => option.value !== row.id)}
                            onChange={(e) => setColumnID(e.target.value)} />
                    </>
                )}
            </FieldGrid>

            {table ? <StatisticsTable table={table} /> : (
                <>
                    {warning && <p className="chi-warning">{warning}</p>}
                    <ChiSquare table={crossTable(records, row, column)} rowLabel={row.label} columnLabel={column.label}
                        counted={counted} />
                </>
            )}
        </>
    );
}
