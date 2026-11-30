// Panel de detalle (propuesta 2): los mismos datos del listado, de una persona.
// Antes estaba en screens/users; lo usan Usuarios y Grupos.
import type { ReactNode } from "react";
import {
    formatDay, formatInstant, fullName, genderLabel, memberTypeLabel, NO_DATA,
} from "../../../../core/application/usecases/users/userLabels";
import type { UserRecord } from "../../../../core/models/user-record";
import { Button } from "./button";
import { DetailPanel } from "./detail-panel";

// UC-202: `onView` abre la página con todos los datos de la persona.
// UC-501: en Grupos, `extraRows` añade datos (puesto, ingreso) y `children` va
// antes de la lista (la dona con su aporte). Sin ellos se ve como siempre.
interface UserDetailProps {
    user: UserRecord;
    onClose: () => void;
    onView: () => void;
    extraRows?: [string, string][];
    children?: ReactNode;
}

export function UserDetail({ user, onClose, onView, extraRows = [], children }: UserDetailProps) {
    // Pares etiqueta-valor que se muestran.
    const rows: [string, string][] = [
        ...extraRows,
        ["Género", genderLabel(user)],
        ["Edad", user.age == null ? NO_DATA : `${user.age} años`],
        ["Fecha de nacimiento", formatDay(user.dateOfBirth)],
        ["Tipo de miembro", memberTypeLabel(user)],
        ["Grupo ULV", user.groupName ?? "Sin grupo"],
        ["Fecha de registro", formatInstant(user.registeredAt)],
    ];

    return (
        <DetailPanel label="Detalle del usuario" userCode={user.userCode} name={fullName(user) || NO_DATA}
            onClose={onClose}>
            {children}
            <dl>
                {rows.map(([label, value]) => (
                    <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            <p>
                <Button fullWidth onClick={onView}>Ver usuario</Button>
            </p>
        </DetailPanel>
    );
}
