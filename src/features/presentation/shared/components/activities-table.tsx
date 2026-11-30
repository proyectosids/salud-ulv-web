// Listado de actividades. Solo lectura. Antes estaba en screens/exercises; lo
// usan Ejercicios y Grupos.
import type { ActivityColumn } from "../../../../core/application/usecases/activities/activityColumns";
import type { ActivityRecord } from "../../../../core/models/activity-record";
import { DataTable } from "./data-table";
import { LinkButton } from "./link-button";

interface ActivitiesTableProps {
    columns: ActivityColumn[];
    // Actividades de la página actual.
    records: ActivityRecord[];
    // UC-501: con `onSelect`, la matrícula abre la vista previa de la persona.
    onSelect?: (userCode: string) => void;
}

export function ActivitiesTable({ columns, records, onSelect }: ActivitiesTableProps) {
    return (
        <DataTable
            rows={records}
            // Una persona puede tener dos actividades a la misma hora.
            rowKey={(record, index) => `${record.userCode}-${record.registeredAt}-${index}`}
            columns={columns.map((column) => ({
                id: column.id,
                header: column.label,
                // El nombre y el grupo pueden bajar de línea; el resto se desplaza de lado.
                wrap: column.id === "name" || column.id === "groupName",
                cell: (record: ActivityRecord) => column.id === "userCode" && onSelect
                    ? <LinkButton onClick={() => onSelect(record.userCode)}>{record.userCode}</LinkButton>
                    : column.web(record),
            }))} />
    );
}
