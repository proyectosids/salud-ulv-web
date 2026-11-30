// UC-501: datos del grupo que se añaden a la vista previa de un integrante.
import { formatInstant } from "../../../../core/application/usecases/users/userLabels";
import type { GroupMember } from "../../../../core/models/group-membership";

export const sinceRow = (member: GroupMember): [string, string] =>
    ["En el grupo desde", member.since ? formatInstant(member.since) : "Sin fecha registrada"];
