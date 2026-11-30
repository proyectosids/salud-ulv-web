// UC-602: sección Grupos. Un grupo (UC-501) o la comparación (UC-502), con los
// mismos datos que su consulta.
import { useState } from "react";
import { ListActivitiesUseCase } from "../../../../core/application/usecases/activities/listByType-usecase";
import { ListAllAnthropometricsUseCase } from "../../../../core/application/usecases/anthropometrics/listAll-usecase";
import { ListActivityGroupsUseCase } from "../../../../core/application/usecases/groups/listActivityGroups-usecase";
import { ListMembershipsUseCase } from "../../../../core/application/usecases/groups/listMemberships-usecase";
import { ListAllUsersUseCase } from "../../../../core/application/usecases/users/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import { ActivityRepo } from "../../../services/activity-services";
import { AnthroRepo } from "../../../services/anthro-services";
import { GroupRepo } from "../../../services/group-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useGroupData, type GroupUseCases } from "../../hooks/group-states";
import { AlertMessage } from "../../shared/components/alert-message";
import { Card } from "../../shared/components/card";
import { ErrorCard } from "../../shared/components/error-card";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { CompareExport } from "./compare-export";
import type { CompareRequest, GroupRequest } from "./export-requests";
import { GroupExport } from "./group-export";
import "../groups/groups-screen.css";

const sessions = new SessionStorageRepo();
const token = () => sessions.read()?.token ?? null;
const userRepo = new UserRepo(token);
const groupRepo = new GroupRepo(token);
const usecases: GroupUseCases = {
    listUsers: new ListAllUsersUseCase(userRepo),
    listGroups: new ListGroupsUseCase(userRepo),
    listMemberships: new ListMembershipsUseCase(groupRepo),
    listActivityGroups: new ListActivityGroupsUseCase(groupRepo),
    listActivities: new ListActivitiesUseCase(new ActivityRepo(token)),
    listAnthro: new ListAllAnthropometricsUseCase(new AnthroRepo(token)),
};

type View = "group" | "compare";

const VIEWS: { value: View; label: string }[] =
    [{ value: "group", label: "Un grupo" }, { value: "compare", label: "Comparar grupos" }];

interface GroupsExportProps {
    initialGroup: GroupRequest;
    // null = no se venía de la comparación.
    initialCompare: CompareRequest | null;
    onUnauthorized: () => void;
}

export function GroupsExport({ initialGroup, initialCompare, onUnauthorized }: GroupsExportProps) {
    const { loading, directory, activityGroups, activities, anthro, reload } = useGroupData(usecases, onUnauthorized);
    const [view, setView] = useState<View>(initialCompare ? "compare" : "group");

    if (loading) return <p role="status">Cargando datos...</p>;

    // Sin cualquiera de las consultas no se exporta: faltarían datos sin que se note.
    const error = directory.error ?? activities.error ?? anthro.error;
    if (error || !directory.data || !activities.data || !anthro.data) {
        return <ErrorCard message={`No se pudieron consultar los datos. ${error ?? ""}`} onRetry={reload} />;
    }

    const data = {
        directory: directory.data, activities: activities.data, anthro: anthro.data,
        activityGroups: activityGroups.data ?? [],
    };

    return (
        // "groups" comparte los estilos de la sección Grupos.
        <div className="page export groups">
            <Card>
                <div className="export-step">
                    <h2>2. Datos</h2>
                    <SegmentedControl label="Contenido" value={view} onChange={setView} options={VIEWS} />
                </div>
                {activityGroups.error && (
                    <AlertMessage message={`No se pudieron consultar los grupos de actividad. ${activityGroups.error}`} />
                )}
            </Card>

            {view === "group"
                ? <GroupExport {...data} initial={initialGroup} />
                : <CompareExport {...data} initial={initialCompare} />}
        </div>
    );
}
