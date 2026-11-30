// UC-301: listado de registros. La matrícula abre el detalle. Antes estaba en
// screens/anthropometrics; lo usan Antropometría y Grupos.
import { columnLabel, FIELDS, formatValue, readValue } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { formatInstant, fullName, genderLabel, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import { DataTable, type Column } from "./data-table";
import { LinkButton } from "./link-button";

interface AnthroTableProps {
    records: Anthropometric[];
    selected: string | null;
    onSelect: (anthropometricID: string) => void;
}

export function AnthroTable({ records, selected, onSelect }: AnthroTableProps) {
    const columns: Column<Anthropometric>[] = [
        {
            id: "userCode", header: "Matrícula",
            cell: (record) => (
                <LinkButton onClick={() => onSelect(record.anthropometricID)}>{record.userCode}</LinkButton>
            ),
        },
        { id: "name", header: "Nombre completo", wrap: true, cell: (record) => fullName(record) || NO_DATA },
        { id: "gender", header: "Género", cell: genderLabel },
        { id: "age", header: "Edad", cell: (record) => record.age ?? NO_DATA },
        ...FIELDS.map((field) => ({
            id: field.id,
            header: columnLabel(field),
            cell: (record: Anthropometric) => formatValue(readValue(record, field.id), field.decimals),
        })),
        { id: "registeredAt", header: "Fecha de registro", cell: (record) => formatInstant(record.registeredAt) },
    ];

    return (
        <DataTable columns={columns} rows={records} rowKey={(record) => record.anthropometricID}
            isSelected={(record) => record.anthropometricID === selected} />
    );
}
