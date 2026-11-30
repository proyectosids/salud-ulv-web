// UC-501: quién integra el grupo consultado y qué actividades cuentan para él.
// Como en la app, solo cuenta lo hecho desde que cada quien entró al grupo.
import type { ActivityRecord } from "../../../models/activity-record";
import type { Group } from "../../../models/group";
import type { GroupMember, GroupMembership } from "../../../models/group-membership";
import type { UserRecord } from "../../../models/user-record";
import { groupWithDescendants } from "../users/groupSummary";

// Un grupo ULV (null = toda la universidad) o un grupo de actividad.
export type GroupSelection =
    | { kind: "ulv"; groupID: number | null }
    | { kind: "activity"; activityGroupID: number };

export function selectMembers(
    users: UserRecord[], memberships: GroupMembership[], groups: Group[], selection: GroupSelection,
): GroupMember[] {
    const byCode = new Map(memberships.map((item) => [item.userCode, item]));
    // Un grupo ULV incluye a sus subáreas, como los filtros de las demás secciones.
    const ids = selection.kind !== "ulv" ? null
        : selection.groupID == null ? new Set(groups.map((group) => group.groupID))
        : groupWithDescendants(groups, selection.groupID);

    return users.flatMap((user): GroupMember[] => {
        const membership = byCode.get(user.userCode);
        if (!membership) return [];
        if (selection.kind === "activity") {
            return membership.activityGroupID === selection.activityGroupID
                ? [{ ...user, since: membership.activityGroupSince }]
                : [];
        }
        return membership.groupID != null && ids!.has(membership.groupID)
            ? [{ ...user, since: membership.groupSince }]
            : [];
    });
}

// Actividades de los integrantes desde que cada quien entró.
export function countedActivities(records: ActivityRecord[], members: GroupMember[]): ActivityRecord[] {
    const since = new Map(members.map((member) =>
        [member.userCode, member.since == null ? null : Date.parse(member.since)]));

    return records.filter((record) => {
        const from = since.get(record.userCode);
        // undefined: no es integrante. null: sin fecha de ingreso, cuenta todo.
        return from !== undefined && (from === null || Date.parse(record.registeredAt) >= from);
    });
}

// Registros que pertenecen a algún integrante (la antropometría no depende de la fecha de ingreso).
export function recordsOfMembers<T extends { userCode: string }>(records: T[], members: GroupMember[]): T[] {
    const codes = new Set(members.map((member) => member.userCode));
    return records.filter((record) => codes.has(record.userCode));
}
