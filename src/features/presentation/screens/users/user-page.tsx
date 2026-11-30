// UC-202: página de un usuario (datos personales, resumen, actividad física y
// antropometría). Solo lectura, salvo el rol de administrador (UC-003).
// UC-602: botón para exportar lo que se está consultando.
// Usa los componentes compartidos de datos, selectores y errores.
import { useEffect, useMemo, useState } from "react";
import { ACTIVITY_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import { readToken } from "../../../../core/application/usecases/auth/sessionRules";
import { GetUserDataUseCase } from "../../../../core/application/usecases/users/getData-usecase";
import { SetAdminUseCase } from "../../../../core/application/usecases/users/setAdmin-usecase";
import { activityDataset, anthroDataset } from "../../../../core/application/usecases/users/personData";
import type { ViewMode } from "../../../../core/application/usecases/users/userPeriods";
import { fullName, genderLabel, memberTypeLabel, NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import type { ActivityType } from "../../../../core/models/activity-record";
import type { UserData } from "../../../../core/models/user-data";
import { SessionStorageRepo } from "../../../services/session-services";
import { UserRepo } from "../../../services/user-services";
import { useUserData } from "../../hooks/user-states";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { ControlBar } from "../../shared/components/control-bar";
import { ErrorCard } from "../../shared/components/error-card";
import { FactList, type Fact } from "../../shared/components/fact-list";
import { LinkButton } from "../../shared/components/link-button";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { ACTIVITY_TILES, ACTIVITY_TYPE_OPTIONS } from "../../shared/helpers/options";
import { AdminRole } from "./admin-role";
import { formatDay, formatInstant } from "./format";
import type { PersonRequest } from "../export/export-requests";
import { activityDonut, anthroDonut } from "./user-donuts";
import { UserRecords } from "./user-records";
import { UserSummary } from "./user-summary";
import "./user-page.css";

// Piezas de la página: el repositorio lee el token de la sesión guardada.
const sessions = new SessionStorageRepo();
const users = new UserRepo(() => sessions.read()?.token ?? null);
const getData = new GetUserDataUseCase(users);
const setAdmin = new SetAdminUseCase(users);

// UC-003: matrícula de quien tiene la sesión, para no ofrecerle quitarse el rol.
const ownUserCode = () => {
    const token = sessions.read()?.token;
    return token ? readToken(token, Date.now())?.user.userCode : undefined;
};

type Section = "summary" | "activity" | "anthro";

const SECTIONS: { value: Section; label: string }[] = [
    { value: "summary", label: "Resumen" },
    { value: "activity", label: "Actividad física" },
    { value: "anthro", label: "Antropometría" },
];

const VIEWS: { value: ViewMode; label: string }[] = [
    { value: "each", label: "Datos individuales" },
    { value: "week", label: "Semana" },
    { value: "month", label: "Mes" },
    { value: "year", label: "Año" },
];

// Datos personales y las tres secciones.
function UserContent({ data, onExport, onUnauthorized }: {
    data: UserData; onExport: (request: PersonRequest) => void; onUnauthorized: () => void;
}) {
    const [section, setSection] = useState<Section>("summary");
    const [type, setType] = useState<ActivityType>("walk");
    const [mode, setMode] = useState<ViewMode>("each");
    const { user } = data;
    // UC-602: periodo elegido en la vista, para exportar el mismo.
    const view = `${section}-${type}-${mode}`;
    const [picked, setPicked] = useState<{ view: string; key: number } | null>(null);
    const onPeriod = (key: number) => setPicked({ view, key });
    const exportView = () => onExport({
        userCode: user.userCode,
        // El resumen no tiene gráficas: se exporta la actividad.
        section: section === "anthro" ? "anthro" : "activity",
        type, mode, period: picked?.view === view ? picked.key : null,
    });

    const activities = useMemo(() => activityDataset(data.activities[type], type), [data, type]);
    const anthro = useMemo(() => anthroDataset(data.anthropometrics, data.user.gender), [data]);

    const facts: Fact[] = [
        {
            label: "Correo electrónico", wide: true,
            value: user.email ? <a href={`mailto:${encodeURI(user.email)}`}>{user.email}</a> : NO_DATA,
        },
        { label: "Género", value: genderLabel(user) },
        { label: "Edad", value: user.age == null ? NO_DATA : `${user.age} años` },
        { label: "Fecha de nacimiento", value: formatDay(user.dateOfBirth) },
        { label: "Tipo de miembro", value: memberTypeLabel(user) },
        { label: "Grupo ULV", value: user.groupName ?? "Sin grupo" },
        { label: "Fecha de registro", value: formatInstant(user.registeredAt) },
    ];

    return (
        <>
            <Card>
                <div className="user-export">
                    <header className="user-heading">
                        <span>Matrícula {user.userCode}</span>
                        <h1>{fullName(user) || NO_DATA}</h1>
                    </header>
                    <Button onClick={exportView}>Exportar</Button>
                </div>
                <FactList facts={facts} />
                {user.isAdmin !== undefined && (
                    <AdminRole key={user.userCode} user={user} isSelf={user.userCode === ownUserCode()}
                        usecase={setAdmin} onUnauthorized={onUnauthorized} />
                )}
            </Card>

            <ControlBar>
                <SegmentedControl label="Sección" value={section} options={SECTIONS} onChange={setSection} />
                {section === "activity" && (
                    <SegmentedControl label="Tipo de actividad" value={type} options={ACTIVITY_TYPE_OPTIONS}
                        onChange={setType} />
                )}
                {section !== "summary" && (
                    <SegmentedControl label="Ver por" value={mode} options={VIEWS} onChange={setMode} />
                )}
            </ControlBar>

            {section === "summary" && <UserSummary data={data} />}

            {/* La clave reinicia la vista al cambiar de sección o de tipo. */}
            {section === "activity" && (
                <UserRecords key={type} onPeriod={onPeriod} dataset={activities} mode={mode} anthro={false} tiles={ACTIVITY_TILES[type]}
                    initial="distance" compare="durationMs"
                    emptyText={`Este usuario no tiene actividades de ${ACTIVITY_LABELS[type].toLowerCase()}.`}
                    donut={activityDonut(data, type, mode)} />
            )}

            {section === "anthro" && (
                <UserRecords key="anthro" onPeriod={onPeriod} dataset={anthro} mode={mode} anthro
                    tiles={["weight", "bodyFatPercentage", "bmi", "smm"]} initial="bodyFatPercentage" compare="weight"
                    emptyText="Este usuario no tiene registros antropométricos."
                    donut={anthroDonut(anthro, user.gender)} />
            )}
        </>
    );
}

interface UserPageProps {
    // La matrícula vive en memoria: nunca se escribe en la dirección.
    userCode: string;
    onBack: () => void;
    onUnauthorized: () => void;
    // UC-501: desde Grupos el botón regresa a esa sección.
    backLabel?: string;
    onExport: (request: PersonRequest) => void;
}

export function UserPage({ userCode, onBack, onUnauthorized, backLabel = "Volver a Usuarios", onExport }: UserPageProps) {
    const { data, loading, error, reload } = useUserData(getData, userCode, onUnauthorized);

    // Al abrir la página se empieza desde arriba. Con llaves: algunos navegadores
    // devuelven una promesa en scrollTo y React la tomaría como limpieza.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="page user-page">
            <LinkButton className="user-back" onClick={onBack}>&larr; {backLabel}</LinkButton>

            {loading && <p role="status">Cargando datos del usuario...</p>}

            {error && (
                <ErrorCard message={error.reason === "not-found"
                    ? error.message
                    : `No se pudieron consultar los datos del usuario. ${error.message}`}
                    onRetry={error.reason !== "not-found" ? reload : undefined} />
            )}

            {data && <UserContent data={data} onExport={onExport} onUnauthorized={onUnauthorized} />}
        </div>
    );
}
