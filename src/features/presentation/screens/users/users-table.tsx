// Listado de usuarios. Solo lectura: la matrícula abre el detalle.
// Usa la tabla compartida (data-table).
import type { UserRecord } from "../../../../core/models/user-record";
import { fullName, genderLabel, memberTypeLabel, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import { DataTable, type Column } from "../../shared/components/data-table";
import { LinkButton } from "../../shared/components/link-button";
import { formatDay, formatInstant } from "./format";

// Usuarios de la página actual, cuál está elegido y qué hacer al elegir.
interface UsersTableProps {
    users: UserRecord[];
    selected: string | null;
    onSelect: (userCode: string) => void;
}

// Tabla del listado; se desplaza de lado si no cabe.
export function UsersTable({ users, selected, onSelect }: UsersTableProps) {
    const columns: Column<UserRecord>[] = [
        {
            id: "userCode", header: "Matrícula",
            cell: (user) => <LinkButton onClick={() => onSelect(user.userCode)}>{user.userCode}</LinkButton>,
        },
        { id: "name", header: "Nombre completo", wrap: true, cell: (user) => fullName(user) || NO_DATA },
        { id: "gender", header: "Género", cell: genderLabel },
        { id: "age", header: "Edad", cell: (user) => user.age ?? NO_DATA },
        { id: "dateOfBirth", header: "Fecha de nacimiento", cell: (user) => formatDay(user.dateOfBirth) },
        { id: "memberType", header: "Tipo de miembro", cell: memberTypeLabel },
        { id: "groupName", header: "Grupo ULV", wrap: true, cell: (user) => user.groupName ?? "Sin grupo" },
        { id: "registeredAt", header: "Fecha de registro", cell: (user) => formatInstant(user.registeredAt) },
    ];

    return (
        <DataTable columns={columns} rows={users} rowKey={(user) => user.userCode}
            isSelected={(user) => user.userCode === selected} />
    );
}
