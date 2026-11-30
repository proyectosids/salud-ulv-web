// Estructura del panel: menú lateral y la sección activa (Usuarios, Antropometría,
// Ejercicios, Grupos o Exportar datos).
// UC-501: se agregó la sección Grupos, con la misma página de usuario de UC-202.
// UC-602: Grupos, la comparación y la página de un usuario también abren la exportación.
// Perfil: sección nueva, abajo en el menú.
import { useState } from "react";
import { EMPTY_ACTIVITY_QUERY, type ActivityQuery } from "../../../../core/application/usecases/activities/filterActivities";
import { EMPTY_ANTHRO_QUERY, type AnthroQuery } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import { EMPTY_USER_QUERY, type UserQuery } from "../../../../core/application/usecases/export/userTables";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { Session } from "../../../../core/models/session";
import { SideMenu, type PanelSection } from "../../shared/components/side-menu";
import { ListAnthropometricPage } from "../anthropometrics/listAll-screen";
import { ExercisesScreen } from "../exercises/exercises-screen";
import {
    EMPTY_GROUP_REQUEST, type CompareRequest, type GroupRequest, type PersonRequest,
} from "../export/export-requests";
import { ExportScreen, type ExportSection } from "../export/export-screen";
import { GroupsScreen } from "../groups/groups-screen";
import { ProfileScreen } from "../profile/profile-screen";
import { UsersScreen } from "../users/users-screen";
import "./panel-screen.css";

// Menú a la izquierda y la sección a la derecha. Si la sesión deja de valer, se cierra.
export function PanelScreen({ session, onLogout }: { session: Session; onLogout: () => void }) {
    const [section, setSection] = useState<PanelSection>("users");
    // UC-601: sección y filtros con los que se abre la exportación (desde el menú, ninguno).
    const [exportSection, setExportSection] = useState<ExportSection>("users");
    const [exportQuery, setExportQuery] = useState<UserQuery>(EMPTY_USER_QUERY);
    const [anthroQuery, setAnthroQuery] = useState<AnthroQuery>(EMPTY_ANTHRO_QUERY);
    const [activityType, setActivityType] = useState<ActivityType>("walk");
    const [activityQuery, setActivityQuery] = useState<ActivityQuery>(EMPTY_ACTIVITY_QUERY);

    // UC-602: lo que se consultaba al pedir exportar un usuario, un grupo o la comparación.
    const [exportPerson, setExportPerson] = useState<PersonRequest | null>(null);
    const [exportGroup, setExportGroup] = useState<GroupRequest>(EMPTY_GROUP_REQUEST);
    const [exportCompare, setExportCompare] = useState<CompareRequest | null>(null);

    // UC-202: usuario cuya página está abierta; solo en memoria, no en la dirección.
    const [viewingUser, setViewingUser] = useState<string | null>(null);

    const resetViews = () => {
        setExportPerson(null);
        setExportGroup(EMPTY_GROUP_REQUEST);
        setExportCompare(null);
    };

    // UC-602: abrir la exportación en una sección, sin la página de usuario abierta.
    const openExport = (target: ExportSection) => {
        resetViews();
        setViewingUser(null);
        setExportSection(target);
        setSection("export");
    };

    const select = (next: PanelSection) => {
        // El menú siempre lleva al listado, no a la página de un usuario.
        setViewingUser(null);
        if (next === section) return;
        setExportSection("users");
        setExportQuery(EMPTY_USER_QUERY);
        setAnthroQuery(EMPTY_ANTHRO_QUERY);
        setActivityType("walk");
        setActivityQuery(EMPTY_ACTIVITY_QUERY);
        resetViews();
        setSection(next);
    };

    const exportUsers = (query: UserQuery) => {
        openExport("users");
        setExportQuery(query);
    };

    const exportUser = (request: PersonRequest) => {
        openExport("users");
        setExportQuery(EMPTY_USER_QUERY);
        setExportPerson(request);
    };

    const exportGroupView = (request: GroupRequest) => {
        openExport("groups");
        setExportGroup(request);
    };

    const exportComparison = (request: CompareRequest) => {
        openExport("groups");
        setExportCompare(request);
    };

    // UC-301: exportar el listado antropométrico con sus filtros.
    const exportAnthro = (query: AnthroQuery) => {
        openExport("anthropometrics");
        setAnthroQuery(query);
    };

    // UC-201 (ejercicios): exportar el tipo de actividad con sus filtros.
    const exportActivities = (type: ActivityType, query: ActivityQuery) => {
        openExport("activity");
        setActivityType(type);
        setActivityQuery(query);
    };

    return (
        <div className="panel">
            <SideMenu section={section} onSelect={select} onLogout={onLogout} />

            <main className="panel-body">
                {section === "users" && (
                    <UsersScreen onUnauthorized={onLogout} onExport={exportUsers} onExportUser={exportUser}
                        viewing={viewingUser} onView={setViewingUser} />
                )}
                {section === "anthropometrics" && (
                    <ListAnthropometricPage onUnauthorized={onLogout} onExport={exportAnthro} />
                )}
                {section === "exercises" && (
                    <ExercisesScreen onUnauthorized={onLogout} onExport={exportActivities} />
                )}
                {section === "groups" && (
                    <GroupsScreen onUnauthorized={onLogout} viewing={viewingUser} onView={setViewingUser}
                        onExport={exportGroupView} onExportCompare={exportComparison} onExportUser={exportUser} />
                )}
                {section === "profile" && <ProfileScreen session={session} onLogout={onLogout} />}
                {section === "export" && (
                    <ExportScreen initialSection={exportSection} initialQuery={exportQuery}
                        initialAnthroQuery={anthroQuery} initialActivityType={activityType}
                        initialActivityQuery={activityQuery} initialPerson={exportPerson} initialGroup={exportGroup}
                        initialCompare={exportCompare} onUnauthorized={onLogout} />
                )}
            </main>
        </div>
    );
}
