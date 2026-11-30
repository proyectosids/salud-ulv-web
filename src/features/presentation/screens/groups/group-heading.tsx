// UC-501: nombre del grupo consultado, dónde está en el organigrama y cuántos lo integran.
// UC-503: junto a las cifras va la imagen del grupo (`picture`).
import type { ReactNode } from "react";
import { genderLabel, memberTypeLabel } from "../../../../core/application/usecases/users/userLabels";
import type { Group } from "../../../../core/models/group";
import type { ActivityGroup, GroupMember } from "../../../../core/models/group-membership";
import { Card } from "../../shared/components/card";
import { FactList } from "../../shared/components/fact-list";

interface GroupHeadingProps {
    groups: Group[];
    // Grupo ULV elegido (null = toda la universidad).
    groupID: number | null;
    // Con grupo de actividad, los dos anteriores no se usan.
    activityGroup: ActivityGroup | null;
    members: GroupMember[];
    filtered: boolean;
    // UC-503: imagen del grupo y sus acciones.
    picture?: ReactNode;
}

// Texto pequeño sobre el nombre: nivel y superiores.
function titles(groups: Group[], groupID: number | null): [string, string] {
    const byID = new Map(groups.map((group) => [group.groupID, group]));
    const group = groupID == null ? undefined : byID.get(groupID);
    if (!group) {
        const roots = groups.filter((item) => item.parentGroupID == null).map((item) => item.name);
        return [[...roots, "toda la universidad"].join(" · "), "Todas las vicerrectorías y direcciones"];
    }

    const path: string[] = [];
    let parent = byID.get(group.parentGroupID ?? -1);
    while (parent) {
        path.unshift(parent.name);
        parent = byID.get(parent.parentGroupID ?? -1);
    }
    return [[group.levelName, path.join(" › ")].filter(Boolean).join(" · "), group.name];
}

export function GroupHeading({ groups, groupID, activityGroup, members, filtered, picture }: GroupHeadingProps) {
    const [eyebrow, name] = activityGroup ? ["Grupo de actividad", activityGroup.name] : titles(groups, groupID);
    const count = (read: (member: GroupMember) => string, value: string) =>
        members.filter((member) => read(member) === value).length;
    const withoutGender = count(genderLabel, "Sin dato");

    const facts: [string, number][] = [
        ["Integrantes", members.length],
        ["Estudiantes", count(memberTypeLabel, "Estudiante")],
        ["Empleados", count(memberTypeLabel, "Empleado")],
        ["Femenino", count(genderLabel, "Femenino")],
        ["Masculino", count(genderLabel, "Masculino")],
        ...(withoutGender > 0 ? [["Género sin dato", withoutGender] as [string, number]] : []),
    ];

    return (
        <Card>
            <div className="group-overview">
                {picture}
                <div className="group-overview-data">
                    <header className="group-heading">
                        <span>{eyebrow}</span>
                        <h2>{name}</h2>
                        {activityGroup?.description && <p>{activityGroup.description}</p>}
                    </header>
                    <FactList facts={facts.map(([label, value]) => ({ label, value }))} />
                    {filtered && <p className="list-count">Cifras de quienes cumplen los filtros.</p>}
                </div>
            </div>
        </Card>
    );
}
