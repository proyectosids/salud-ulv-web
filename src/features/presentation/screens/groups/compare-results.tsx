// UC-502: la comparación: una tarjeta por grupo, filtros comunes y las secciones
// de progreso, actividad física y antropometría. Solo lectura.
// UC-503: cada tarjeta lleva la imagen de su grupo.
// Usa los filtros, selectores, errores y datos compartidos.
import { useState } from "react";
import type { IGetGroupImage } from "../../../../core/application/repos/usecases/group-image-usecases";
import { attributeLabel } from "../../../../core/application/usecases/activities/activityStatistics";
import { ATTRIBUTES, columnLabel } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import type { Measure } from "../../../../core/application/usecases/groups/compareGroups";
import { resolveImage } from "../../../../core/application/usecases/groups/groupImages";
import type { GroupPeriod } from "../../../../core/application/usecases/groups/groupPeriods";
import type { ValueRange } from "../../../../core/application/usecases/groups/valueRange";
import { genderLabel } from "../../../../core/application/usecases/users/userLabels";
import { dayNumber, periodKey, type PeriodMode } from "../../../../core/application/usecases/users/userPeriods";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { Group } from "../../../../core/models/group";
import type { GroupImage } from "../../../../core/models/group-image";
import type { Part } from "../../hooks/group-states";
import type { CompareRequest } from "../export/export-requests";
import { Button } from "../../shared/components/button";
import { Card } from "../../shared/components/card";
import { ControlBar } from "../../shared/components/control-bar";
import { MessageCard } from "../../shared/components/empty-state";
import { ErrorCard } from "../../shared/components/error-card";
import { FactList } from "../../shared/components/fact-list";
import { LinkButton } from "../../shared/components/link-button";
import { PersonFilters } from "../../shared/components/person-filters";
import { RecordingModeSelect } from "../../shared/components/recording-mode-select";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { ValueRangeFields } from "../../shared/components/value-range-fields";
import { ACTIVITY_TYPE_OPTIONS, GROUP_SECTION_OPTIONS, PERIOD_OPTIONS } from "../../shared/helpers/options";
import { CompareActivityView } from "./compare-activity";
import { CompareAnthroView } from "./compare-anthro";
import { CompareProgressView } from "./compare-progress";
import { comparableAttributes, type ComparedGroup } from "./compare-types";
import { GroupPicture } from "./group-picture";

type Section = "progress" | "activity" | "anthro";
// Periodo elegido para una forma de ver; al cambiarla se vuelve al actual.
type Chosen = { mode: PeriodMode; key: number } | null;

const MEASURES: { value: Measure; label: string }[] = [
    { value: "average", label: "Promedio por integrante" },
    { value: "total", label: "Total del grupo" },
];

export interface Filters {
    memberType: string;
    gender: string;
}

interface CompareResultsProps {
    // Con los integrantes que cumplen los filtros.
    groups: ComparedGroup[];
    base: number;
    isActivity: boolean;
    filters: Filters;
    onFilters: (filters: Filters) => void;
    activities: Part<Record<ActivityType, ActivityRecord[]>>;
    anthro: Part<Anthropometric[]>;
    onReload: () => void;
    onBase: (id: number) => void;
    onViewGroup: (id: number) => void;
    // UC-602: exportar lo que se está comparando.
    onExport: (request: CompareRequest) => void;
    // UC-503: árbol de grupos (para heredar) e imágenes.
    allGroups: Group[];
    images: GroupImage[];
    getImage: IGetGroupImage;
}

export function CompareResults({
    groups, base, isActivity, filters, onFilters, activities, anthro, onReload, onBase, onViewGroup, onExport,
    allGroups, images, getImage,
}: CompareResultsProps) {
    // Qué se ve y en qué periodo (la antropometría empieza con todo).
    const [section, setSection] = useState<Section>("progress");
    const [type, setType] = useState<ActivityType>("walk");
    const [mode, setMode] = useState<GroupPeriod>("week");
    const [chosen, setChosen] = useState<Chosen>(null);
    const [anthroMode, setAnthroMode] = useState<GroupPeriod>("all");
    const [anthroChosen, setAnthroChosen] = useState<Chosen>(null);
    const [measure, setMeasure] = useState<Measure>("average");
    // Filtros propios de cada sección.
    const [recordingMode, setRecordingMode] = useState("");
    const [activityRange, setActivityRange] = useState<ValueRange>({ attribute: "distance", min: "", max: "" });
    const [anthroRange, setAnthroRange] = useState<ValueRange>({ attribute: "bmi", min: "", max: "" });

    // Los grupos de actividad cuentan cada uno la suya.
    const activeType = isActivity ? null : type;
    const hasWalk = activeType === "walk" || groups.some((group) => group.activityType === "walk");

    const now = new Date();
    const today = dayNumber(now.getFullYear(), now.getMonth(), now.getDate());
    const currentMode = section === "anthro" ? anthroMode : mode;
    const choice = section === "anthro" ? anthroChosen : chosen;
    const period = currentMode === "all" ? 0
        : choice?.mode === currentMode ? choice.key : periodKey(today, currentMode);
    const choosePeriod = (key: number) => {
        if (currentMode === "all") return;
        (section === "anthro" ? setAnthroChosen : setChosen)({ mode: currentMode, key });
    };

    // Atributos por los que se puede filtrar en actividad; al cambiar de tipo puede
    // que el elegido ya no exista.
    const attributes = comparableAttributes(activeType);
    const ranged = attributes.some((item) => item.id === activityRange.attribute) ? activityRange
        : { attribute: "distance", min: "", max: "" };

    // UC-602: la base va primero, como en la exportación.
    const exportView = () => onExport({
        kind: isActivity ? "activity" : "ulv",
        ids: [groups[base].id, ...groups.filter((_, index) => index !== base).map((group) => group.id)],
        memberType: filters.memberType, gender: filters.gender, recordingMode, section, type, mode, anthroMode,
        period: chosen?.mode === mode ? chosen.key : null,
        anthroPeriod: anthroChosen?.mode === anthroMode ? anthroChosen.key : null,
        measure, activityRange, anthroRange,
    });

    const failed = (what: string, error: string) => (
        <ErrorCard message={`No se pueden comparar los grupos: no se consultaron ${what}. ${error}`}
            onRetry={onReload} />
    );

    const content = () => {
        const shared = { groups, base, mode: currentMode, period, today, onPeriod: choosePeriod };
        if (section === "anthro") {
            if (anthro.error) return failed("los datos antropométricos", anthro.error);
            return anthro.data && <CompareAnthroView {...shared} anthro={anthro.data} range={anthroRange} />;
        }
        if (activities.error) return failed("las actividades", activities.error);
        if (!activities.data) return null;
        return section === "progress"
            ? <CompareProgressView {...shared} activities={activities.data} type={activeType} measure={measure} />
            : <CompareActivityView key={activeType ?? "activity"} {...shared} activities={activities.data}
                type={activeType} recordingMode={hasWalk ? recordingMode : ""} range={ranged} />;
    };

    return (
        <>
            <div className="compare-export">
                <Button onClick={exportView}>Exportar</Button>
            </div>

            <div className="compare-cards">
                {groups.map((group, index) => {
                    const count = (value: string) =>
                        group.members.filter((member) => genderLabel(member) === value).length;
                    return (
                        <Card key={group.id}>
                            <div className="compare-card-picture">
                                <GroupPicture getImage={getImage} name={group.name}
                                    image={resolveImage(images, allGroups,
                                        { kind: isActivity ? "activity" : "ulv", id: group.id })?.image ?? null} />
                            </div>
                            <header className="compare-card-title">
                                <h2>
                                    <span className={`series-dot series-${group.tone}`} aria-hidden="true" />
                                    {group.name}
                                </h2>
                                {index === base ? <span className="compare-badge">Base</span> : (
                                    <LinkButton onClick={() => onBase(group.id)}>Usar como base</LinkButton>
                                )}
                            </header>
                            <p className="list-count">{group.path}</p>
                            <FactList facts={[
                                { label: "Integrantes", value: group.members.length },
                                { label: "Femenino", value: count("Femenino") },
                                { label: "Masculino", value: count("Masculino") },
                            ]} />
                            <LinkButton onClick={() => onViewGroup(group.id)}>Ver grupo</LinkButton>
                        </Card>
                    );
                })}
            </div>

            <Card>
                <PersonFilters values={filters} onChange={(changed) => onFilters({ ...filters, ...changed })}
                    withSearch={false} searchRole={false}>
                    {section === "activity" && hasWalk && (
                        <RecordingModeSelect value={recordingMode} onChange={setRecordingMode} />
                    )}
                </PersonFilters>
                {section !== "progress" && (
                    <div className="list-sort">
                        {section === "activity" ? (
                            <ValueRangeFields range={ranged} onChange={setActivityRange}
                                options={attributes.map((item) => ({ value: item.id, label: attributeLabel(item) }))} />
                        ) : (
                            <ValueRangeFields range={anthroRange} onChange={setAnthroRange}
                                options={ATTRIBUTES.map((item) => ({ value: item.id, label: columnLabel(item) }))} />
                        )}
                    </div>
                )}
                <p className="list-count">Los filtros se aplican igual a todos los grupos.</p>
            </Card>

            <ControlBar>
                <SegmentedControl label="Sección" value={section} options={GROUP_SECTION_OPTIONS}
                    onChange={setSection} />
                {section !== "anthro" && !isActivity && (
                    <SegmentedControl label="Tipo de actividad" value={type} options={ACTIVITY_TYPE_OPTIONS}
                        onChange={setType} />
                )}
                <SegmentedControl label="Ver por" value={currentMode} options={PERIOD_OPTIONS}
                    onChange={section === "anthro" ? setAnthroMode : setMode} />
                {section === "progress" && (
                    <SegmentedControl label="Medida" value={measure} options={MEASURES} onChange={setMeasure} />
                )}
            </ControlBar>

            {groups.every((group) => group.members.length === 0)
                ? <MessageCard>Ningún integrante de estos grupos cumple los filtros elegidos.</MessageCard>
                : content()}
        </>
    );
}
