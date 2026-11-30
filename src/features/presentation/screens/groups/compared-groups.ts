// UC-502: los grupos elegidos con sus integrantes y color. Salió de compare-view.tsx
// para que la exportación (UC-602) los arme igual.
import { selectMembers } from "../../../../core/application/usecases/groups/groupMembers";
import { filterUsers } from "../../../../core/application/usecases/users/filterUsers";
import { groupPath } from "../../../../core/application/usecases/users/groupSummary";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { GroupDirectory } from "../../hooks/group-states";
import { TONES, type ComparedGroup, type GroupKind } from "./compare-types";

export function comparedGroups(
    data: GroupDirectory, kind: GroupKind, chosen: number[],
    activityList: { id: number; name: string; type: ActivityType }[],
    filters: { memberType: string; gender: string },
): ComparedGroup[] {
    const byID = new Map(data.groups.map((group) => [group.groupID, group.name]));

    return chosen.map((id, index) => {
        const members = selectMembers(data.users, data.memberships, data.groups,
            kind === "ulv" ? { kind: "ulv", groupID: id } : { kind: "activity", activityGroupID: id });
        const parents = kind === "ulv" ? groupPath(data.groups, id).slice(0, -1).map((item) => byID.get(item)) : [];
        const activity = activityList.find((group) => group.id === id);
        return {
            id,
            name: kind === "ulv" ? byID.get(id)! : activity!.name,
            path: kind === "activity" ? "Grupo de actividad" : parents.join(" › ") || "Primer nivel del organigrama",
            tone: TONES[index],
            activityType: kind === "activity" ? activity!.type : null,
            members: filterUsers(members, { groupIDs: null, ...filters }),
        };
    });
}
