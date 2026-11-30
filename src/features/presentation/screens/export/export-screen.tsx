// Exportar datos (UC_601_exportData). Solo lectura.
// UC-301: se habilitó la sección Antropometría.
// UC-201 (ejercicios): se habilitó la sección Actividad física.
// UC-602: se agregó Grupos (un grupo o la comparación) y las gráficas.
// Usa el encabezado y la página compartidos.
import { useState } from "react";
import type { ActivityQuery } from "../../../../core/application/usecases/activities/filterActivities";
import type { AnthroQuery } from "../../../../core/application/usecases/anthropometrics/anthroQuery";
import type { UserQuery } from "../../../../core/application/usecases/export/userTables";
import type { ActivityType } from "../../../../core/models/activity-record";
import { Card } from "../../shared/components/card";
import { PageHeader } from "../../shared/components/page-header";
import { ActivitiesExport } from "./activities-export";
import { AnthroExport } from "./anthro-export";
import type { CompareRequest, GroupRequest, PersonRequest } from "./export-requests";
import { GroupsExport } from "./groups-export";
import { UsersExport } from "./users-export";
import "./export-screen.css";

export type ExportSection = "users" | "anthropometrics" | "activity" | "groups";

// Secciones exportables. Para agregar una: crear su componente (paso 2 + ExportFile),
// agregarla aquí y elegirla abajo.
const SECTIONS: { id: ExportSection; label: string }[] = [
    { id: "users", label: "Usuarios" },
    { id: "anthropometrics", label: "Antropometría" },
    { id: "activity", label: "Actividad física" },
    { id: "groups", label: "Grupos" },
];

interface ExportScreenProps {
    initialSection: ExportSection;
    initialQuery: UserQuery;
    initialAnthroQuery: AnthroQuery;
    initialActivityType: ActivityType;
    initialActivityQuery: ActivityQuery;
    // UC-602: lo que se consultaba en la página de un usuario, en Grupos o al comparar.
    initialPerson: PersonRequest | null;
    initialGroup: GroupRequest;
    initialCompare: CompareRequest | null;
    onUnauthorized: () => void;
}

export function ExportScreen({
    initialSection, initialQuery, initialAnthroQuery, initialActivityType, initialActivityQuery, initialPerson,
    initialGroup, initialCompare, onUnauthorized,
}: ExportScreenProps) {
    const [section, setSection] = useState<ExportSection>(initialSection);

    return (
        <div className="page export">
            <PageHeader title="Exportar datos y gráficas" />

            <Card>
                <div className="export-step">
                    <h2>1. Sección</h2>
                    <div className="export-sections">
                        {SECTIONS.map((item) => (
                            <button key={item.id} type="button" className="chip" aria-pressed={item.id === section}
                                onClick={() => setSection(item.id)}>
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
            </Card>

            {section === "users" && (
                <UsersExport initialQuery={initialQuery} initialPerson={initialPerson}
                    onUnauthorized={onUnauthorized} />
            )}
            {section === "anthropometrics" && (
                <AnthroExport initialQuery={initialAnthroQuery} onUnauthorized={onUnauthorized} />
            )}
            {section === "activity" && (
                <ActivitiesExport initialType={initialActivityType} initialQuery={initialActivityQuery}
                    onUnauthorized={onUnauthorized} />
            )}
            {section === "groups" && (
                <GroupsExport initialGroup={initialGroup} initialCompare={initialCompare}
                    onUnauthorized={onUnauthorized} />
            )}
        </div>
    );
}
