// Consultar datos de grupo (groups/UC_501_consultData). Solo lectura: un grupo
// ULV (o toda la universidad) o uno de actividad, con su progreso, actividad
// física y antropometría. El perfil de un integrante se abre como en UC-202.
// UC-502: se agregó "Comparar grupos", que abre compare-view.tsx.
// UC-602: botón "Exportar" con el grupo, los filtros y el periodo consultados.
// UC-503: imagen del grupo en el encabezado, con agregar, cambiar y quitar.
// Usa los componentes compartidos de encabezado, filtros, selectores y errores.
import { useState } from "react";
import { ListActivitiesUseCase } from "../../../../core/application/usecases/activities/listByType-usecase";
import { ListAllAnthropometricsUseCase } from "../../../../core/application/usecases/anthropometrics/listAll-usecase";
import { GetGroupImageUseCase } from "../../../../core/application/usecases/groups/getGroupImage-usecase";
import { resolveImage, rootGroupID } from "../../../../core/application/usecases/groups/groupImages";
import { ListGroupImagesUseCase } from "../../../../core/application/usecases/groups/listGroupImages-usecase";
import { RemoveGroupImageUseCase } from "../../../../core/application/usecases/groups/removeGroupImage-usecase";
import { SaveGroupImageUseCase } from "../../../../core/application/usecases/groups/saveGroupImage-usecase";
import { selectMembers, type GroupSelection } from "../../../../core/application/usecases/groups/groupMembers";
import type { GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import { ListActivityGroupsUseCase } from "../../../../core/application/usecases/groups/listActivityGroups-usecase";
import { ListMembershipsUseCase } from "../../../../core/application/usecases/groups/listMemberships-usecase";
import { filterUsers } from "../../../../core/application/usecases/users/filterUsers";
import { ListAllUsersUseCase } from "../../../../core/application/usecases/users/listAll-usecase";
import { ListGroupsUseCase } from "../../../../core/application/usecases/users/listGroups-usecase";
import { dayNumber, periodKey, type PeriodMode } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityType } from "../../../../core/models/activity-record";
import { ActivityRepo } from "../../../services/activity-services";
import { AnthroRepo } from "../../../services/anthro-services";
import { GroupImageRepo } from "../../../services/group-image-services";
import { GroupRepo } from "../../../services/group-services";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useGroupData, type GroupUseCases } from "../../hooks/group-states";
import { useGroupImages, type GroupImageUseCases } from "../../hooks/group-image-states";
import type { CompareRequest, GroupRequest, PersonRequest } from "../export/export-requests";
import { AlertMessage } from "../../shared/components/alert-message";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { ControlBar } from "../../shared/components/control-bar";
import { MessageCard } from "../../shared/components/empty-state";
import { ErrorCard } from "../../shared/components/error-card";
import { GroupFilter } from "../../shared/components/group-filter";
import { PageHeader } from "../../shared/components/page-header";
import { PersonFilters, type PersonFilterValues } from "../../shared/components/person-filters";
import { RecordingModeSelect } from "../../shared/components/recording-mode-select";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { ACTIVITY_TYPE_OPTIONS, GROUP_SECTION_OPTIONS, PERIOD_OPTIONS } from "../../shared/helpers/options";
import { UserPage } from "../users/user-page";
import { EMPTY_COMPARISON, type Comparison, type GroupKind } from "./compare-types";
import { GroupCompare } from "./compare-view";
import { GroupActivityView } from "./group-activity";
import { GroupAnthroView } from "./group-anthro";
import { GroupHeading } from "./group-heading";
import { GroupImageEditor } from "./group-image-editor";
import { GroupProgressView } from "./group-progress";
import "./groups-screen.css";

// Piezas de la pantalla: los repositorios leen el token de la sesión guardada.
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

const imageRepo = new GroupImageRepo(token);
const imageUsecases: GroupImageUseCases = {
    listImages: new ListGroupImagesUseCase(imageRepo),
    getImage: new GetGroupImageUseCase(imageRepo),
    saveImage: new SaveGroupImageUseCase(imageRepo),
    removeImage: new RemoveGroupImageUseCase(imageRepo),
};

type Kind = "ulv" | "activity";
type Section = "progress" | "activity" | "anthro";
// Periodo elegido para una forma de ver; al cambiarla se vuelve al actual.
type Chosen = { mode: PeriodMode; key: number } | null;

const KINDS: { value: Kind; label: string }[] = [
    { value: "ulv", label: "Grupo ULV" },
    { value: "activity", label: "Grupo de actividad" },
];

interface GroupsScreenProps {
    onUnauthorized: () => void;
    // Usuario cuya página está abierta (null = la sección) y cómo cambiarlo.
    viewing: string | null;
    onView: (userCode: string | null) => void;
    // UC-602: abrir la exportación.
    onExport: (request: GroupRequest) => void;
    onExportCompare: (request: CompareRequest) => void;
    onExportUser: (request: PersonRequest) => void;
}

export function GroupsScreen({
    onUnauthorized, viewing, onView, onExport, onExportCompare, onExportUser,
}: GroupsScreenProps) {
    const { loading, directory, activityGroups, activities, anthro, reload } = useGroupData(usecases, onUnauthorized);
    // UC-503: qué grupos tienen imagen y cómo cambiarla.
    const pictures = useGroupImages(imageUsecases, onUnauthorized);
    // Qué grupo se consulta. Al entrar: toda la universidad.
    const [kind, setKind] = useState<Kind>("ulv");
    const [groupID, setGroupID] = useState<number | null>(null);
    const [activityGroupID, setActivityGroupID] = useState<number | null>(null);
    // Búsqueda y filtros.
    const [search, setSearch] = useState("");
    const [memberType, setMemberType] = useState("");
    const [gender, setGender] = useState("");
    const [recordingMode, setRecordingMode] = useState("");
    // Qué se ve y en qué periodo (la antropometría empieza con todo).
    const [section, setSection] = useState<Section>("progress");
    const [type, setType] = useState<ActivityType>("walk");
    const [mode, setMode] = useState<GroupPeriod>("week");
    const [chosen, setChosen] = useState<Chosen>(null);
    const [anthroMode, setAnthroMode] = useState<GroupPeriod>("all");
    const [anthroChosen, setAnthroChosen] = useState<Chosen>(null);
    // Integrante con la vista previa abierta.
    const [selected, setSelected] = useState<string | null>(null);
    // UC-502: si se está comparando y qué grupos se eligieron.
    const [comparing, setComparing] = useState(false);
    const [comparison, setComparison] = useState<Comparison>(EMPTY_COMPARISON);

    // UC-202: la página de un integrante. La sección conserva lo elegido para volver.
    if (viewing) {
        return (
            <UserPage key={viewing} userCode={viewing} backLabel="Volver a Grupos" onExport={onExportUser}
                onBack={() => onView(null)} onUnauthorized={onUnauthorized} />
        );
    }

    // UC-502: "Ver grupo" abre aquí la consulta del grupo comparado.
    if (comparing) {
        const viewGroup = (next: GroupKind, id: number) => {
            setKind(next);
            if (next === "ulv") setGroupID(id);
            else setActivityGroupID(id);
            setSelected(null);
            setComparing(false);
        };
        return (
            <GroupCompare loading={loading} directory={directory} activityGroups={activityGroups}
                activities={activities} anthro={anthro} onReload={reload} comparison={comparison}
                images={pictures.images ?? []} getImage={imageUsecases.getImage}
                onChange={setComparison} onBack={() => setComparing(false)} onViewGroup={viewGroup}
                onExport={onExportCompare} />
        );
    }

    const now = new Date();
    const today = dayNumber(now.getFullYear(), now.getMonth(), now.getDate());
    const periodOf = (current: GroupPeriod, choice: Chosen) =>
        current === "all" ? 0 : choice?.mode === current ? choice.key : periodKey(today, current);

    const data = directory.data;
    // Si no se ha elegido, el primer grupo de actividad.
    const activityGroup = kind === "activity"
        ? activityGroups.data?.find((group) => group.activityGroupID === activityGroupID) ?? activityGroups.data?.[0] ?? null
        : null;
    const selection: GroupSelection | null = kind === "ulv" ? { kind: "ulv", groupID }
        : activityGroup ? { kind: "activity", activityGroupID: activityGroup.activityGroupID } : null;
    const allMembers = data && selection ? selectMembers(data.users, data.memberships, data.groups, selection) : [];
    const members = filterUsers(allMembers, { groupIDs: null, memberType, gender });
    // Un grupo de actividad solo cuenta la suya.
    const activeType = activityGroup?.activityType ?? type;
    const currentMode = section === "anthro" ? anthroMode : mode;
    const period = periodOf(currentMode, section === "anthro" ? anthroChosen : chosen);
    const choosePeriod = (key: number) => {
        if (currentMode === "all") return;
        (section === "anthro" ? setAnthroChosen : setChosen)({ mode: currentMode, key });
    };
    const resetKey = [kind, groupID, activityGroup?.activityGroupID, memberType, gender, activeType, currentMode, period]
        .join("|");

    // UC-602: exportar lo que se está consultando.
    const exportView = () => onExport({
        kind, groupID, search, memberType, gender, recordingMode, section, type: activeType, mode, anthroMode,
        activityGroupID: activityGroup?.activityGroupID ?? activityGroupID,
        period: chosen?.mode === mode ? chosen.key : null,
        anthroPeriod: anthroChosen?.mode === anthroMode ? anthroChosen.key : null,
    });

    // UC-503: la imagen del grupo consultado. "Toda la universidad" usa la raíz.
    const imageID = kind === "activity" ? activityGroup?.activityGroupID ?? null
        : groupID ?? (data ? rootGroupID(data.groups) : null);
    const picture = () => {
        if (!data || imageID == null) return null;
        if (pictures.error) {
            return (
                <div className="group-image">
                    <AlertMessage message={`No se pudo consultar la imagen. ${pictures.error}`} />
                    <Button onClick={pictures.reload}>Reintentar</Button>
                </div>
            );
        }
        if (!pictures.images) return null;
        const target = { kind, id: imageID };
        const name = kind === "activity" ? activityGroup!.name
            : data.groups.find((group) => group.groupID === imageID)?.name ?? "el grupo";
        return (
            // La clave descarta la foto sin guardar al cambiar de grupo.
            <GroupImageEditor key={`${kind}:${imageID}`} target={target} name={name}
                resolved={resolveImage(pictures.images, data.groups, target)}
                actions={{ getImage: imageUsecases.getImage, save: pictures.save, remove: pictures.remove }} />
        );
    };

    // Cambiar de grupo cierra la vista previa.
    const choose = <T,>(setter: (value: T) => void) => (value: T) => {
        setter(value);
        setSelected(null);
    };

    const failed = (what: string, error: string) => (
        <ErrorCard message={`No se pudieron consultar ${what}. ${error}`} onRetry={reload} />
    );

    // La búsqueda solo filtra; cambiar de filtro cierra la vista previa.
    const changeFilters = (changed: Partial<PersonFilterValues>) => {
        if (changed.search !== undefined) setSearch(changed.search);
        if (changed.memberType !== undefined) choose(setMemberType)(changed.memberType);
        if (changed.gender !== undefined) choose(setGender)(changed.gender);
    };

    // Contenido de la sección elegida.
    const content = () => {
        if (!data) return null;
        const shared = {
            members, mode: currentMode, period, today, onPeriod: choosePeriod, groups: data.groups,
            groupID: kind === "ulv" ? groupID : null, search, resetKey, selected, onSelect: setSelected,
            onView,
        };
        if (section === "anthro") {
            if (anthro.error) return failed("los datos antropométricos", anthro.error);
            return anthro.data && <GroupAnthroView {...shared} anthro={anthro.data} />;
        }
        if (activities.error) return failed("las actividades", activities.error);
        if (!activities.data) return null;
        return section === "progress"
            ? <GroupProgressView {...shared} activities={activities.data} type={activeType}
                isActivityGroup={kind === "activity"} />
            // La clave reinicia atributos y orden al cambiar de actividad.
            : <GroupActivityView key={activeType} {...shared} activities={activities.data[activeType]}
                type={activeType} recordingMode={recordingMode} />;
    };

    return (
        <div className="page groups">
            <PageHeader title="Grupos" total={data && selection && (
                <><strong>{allMembers.length}</strong> {allMembers.length === 1 ? "integrante" : "integrantes"}</>
            )}>
                {data && selection && (
                    <>
                        <Button onClick={() => setComparing(true)}>Comparar grupos</Button>
                        <Button onClick={exportView}>Exportar</Button>
                    </>
                )}
            </PageHeader>

            {loading && <p role="status">Cargando grupos...</p>}
            {directory.error && failed("los grupos", directory.error)}

            {data && (
                <>
                    <ControlBar>
                        <SegmentedControl label="Clase de grupo" value={kind} options={KINDS} onChange={choose(setKind)} />
                    </ControlBar>

                    <Card>
                        {kind === "activity" && (activityGroups.data && activityGroup ? (
                            <div className="group-choice">
                                <SegmentedControl label="Grupo de actividad" value={String(activityGroup.activityGroupID)}
                                    options={activityGroups.data.map((group) =>
                                        ({ value: String(group.activityGroupID), label: group.name }))}
                                    onChange={(value) => choose(setActivityGroupID)(Number(value))} />
                            </div>
                        ) : activityGroups.error ? (
                            <AlertMessage message={`No se pudieron consultar los grupos de actividad. ${activityGroups.error}`} />
                        ) : (
                            <p role="status">No hay grupos de actividad.</p>
                        ))}
                        {/* Búsqueda por matrícula o nombre y filtros. */}
                        <PersonFilters values={{ search, memberType, gender }} onChange={changeFilters}>
                            {section === "activity" && activeType === "walk" && (
                                <RecordingModeSelect value={recordingMode} onChange={setRecordingMode} />
                            )}
                        </PersonFilters>
                        {/* Mismo filtro de grupo que en las demás secciones. */}
                        {kind === "ulv" && <GroupFilter groups={data.groups} value={groupID} onChange={choose(setGroupID)} />}
                    </Card>

                    {selection && (
                        <>
                            <GroupHeading groups={data.groups} groupID={groupID} activityGroup={activityGroup}
                                members={members} filtered={memberType !== "" || gender !== ""} picture={picture()} />

                            {allMembers.length === 0 ? (
                                <MessageCard>Este grupo no tiene integrantes.</MessageCard>
                            ) : members.length === 0 ? (
                                <MessageCard>Ningún integrante cumple los filtros elegidos.</MessageCard>
                            ) : (
                                <>
                                    <ControlBar>
                                        <SegmentedControl label="Sección" value={section} options={GROUP_SECTION_OPTIONS}
                                            onChange={choose(setSection)} />
                                        {section !== "anthro" && kind === "ulv" && (
                                            <SegmentedControl label="Tipo de actividad" value={type}
                                                options={ACTIVITY_TYPE_OPTIONS} onChange={setType} />
                                        )}
                                        <SegmentedControl label="Ver por" value={currentMode} options={PERIOD_OPTIONS}
                                            onChange={section === "anthro" ? setAnthroMode : setMode} />
                                    </ControlBar>

                                    {content()}
                                </>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    );
}
