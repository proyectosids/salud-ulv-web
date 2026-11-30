// UC-602: sección, periodo y filtros comunes a un grupo y a la comparación.
import { PeriodSelect } from "../../shared/components/period-select";
import { PersonFilters } from "../../shared/components/person-filters";
import { RecordingModeSelect } from "../../shared/components/recording-mode-select";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { ACTIVITY_TYPE_OPTIONS, GROUP_SECTION_OPTIONS, PERIOD_OPTIONS } from "../../shared/helpers/options";
import type { GroupViewRequest } from "./export-requests";

const KINDS: { value: GroupViewRequest["kind"]; label: string }[] =
    [{ value: "ulv", label: "Grupo ULV" }, { value: "activity", label: "Grupo de actividad" }];

export function GroupKindField({ value, onChange }: {
    value: GroupViewRequest["kind"];
    onChange: (kind: GroupViewRequest["kind"]) => void;
}) {
    return <SegmentedControl label="Clase de grupo" value={value} options={KINDS} onChange={onChange} />;
}

interface GroupViewFieldsProps {
    view: GroupViewRequest;
    onChange: (values: Partial<GroupViewRequest>) => void;
    // El periodo en uso (según la sección) y los que tienen datos.
    period: number;
    choices: number[];
    // false: el tipo de actividad lo fija el grupo de actividad.
    chooseType: boolean;
    showRecordingMode: boolean;
}

export function GroupViewFields({
    view, onChange, period, choices, chooseType, showRecordingMode,
}: GroupViewFieldsProps) {
    const anthro = view.section === "anthro";
    const mode = anthro ? view.anthroMode : view.mode;

    return (
        <>
            <div className="export-step">
                <SegmentedControl label="Sección" value={view.section} options={GROUP_SECTION_OPTIONS}
                    onChange={(section) => onChange({ section })} />
                {!anthro && chooseType && (
                    <SegmentedControl label="Tipo de actividad" value={view.type} options={ACTIVITY_TYPE_OPTIONS}
                        onChange={(type) => onChange({ type })} />
                )}
                <SegmentedControl label="Ver por" value={mode} options={PERIOD_OPTIONS}
                    onChange={(next) => onChange(anthro
                        ? { anthroMode: next, anthroPeriod: null } : { mode: next, period: null })} />
            </div>

            <PersonFilters values={view} onChange={onChange} withSearch={false} searchRole={false}
                className="export-filters"
                before={mode !== "all" && (
                    <PeriodSelect mode={mode} value={period} choices={choices}
                        onChange={(key) => onChange(anthro ? { anthroPeriod: key } : { period: key })} />
                )}>
                {showRecordingMode && (
                    <RecordingModeSelect value={view.recordingMode}
                        onChange={(recordingMode) => onChange({ recordingMode })} />
                )}
            </PersonFilters>
        </>
    );
}
