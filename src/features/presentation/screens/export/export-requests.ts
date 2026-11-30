// UC-602: con qué se abre la exportación desde Grupos, la comparación o la página
// de un usuario, para conservar lo que se estaba consultando.
import type { GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import type { Measure } from "../../../../core/application/usecases/groups/compareGroups";
import type { ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import type { ViewMode } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityType } from "../../../../core/models/activity-record";

export type GroupSection = "progress" | "activity" | "anthro";

// Periodo y filtros comunes a un grupo y a la comparación. `period` null = el actual.
export interface GroupViewRequest {
    kind: "ulv" | "activity";
    memberType: string;
    gender: string;
    recordingMode: string;
    section: GroupSection;
    type: ActivityType;
    mode: GroupPeriod;
    period: number | null;
    anthroMode: GroupPeriod;
    anthroPeriod: number | null;
}

export interface GroupRequest extends GroupViewRequest {
    groupID: number | null;
    activityGroupID: number | null;
    search: string;
}

export interface CompareRequest extends GroupViewRequest {
    // Grupos elegidos; el primero es la base.
    ids: number[];
    measure: Measure;
    activityRange: ValueRange;
    anthroRange: ValueRange;
}

export interface PersonRequest {
    userCode: string;
    section: "activity" | "anthro";
    type: ActivityType;
    mode: ViewMode;
    period: number | null;
}

export const EMPTY_GROUP_VIEW: GroupViewRequest = {
    kind: "ulv", memberType: "", gender: "", recordingMode: "", section: "progress", type: "walk", mode: "week",
    period: null, anthroMode: "all", anthroPeriod: null,
};

export const EMPTY_GROUP_REQUEST: GroupRequest =
    { ...EMPTY_GROUP_VIEW, groupID: null, activityGroupID: null, search: "" };

export const EMPTY_COMPARE_REQUEST: CompareRequest = {
    ...EMPTY_GROUP_VIEW, ids: [], measure: "average",
    activityRange: { attribute: "distance", min: "", max: "" },
    anthroRange: { attribute: "bmi", min: "", max: "" },
};
