// Comparar datos entre grupos (groups/UC_502_compareGroups). Solo lectura: se
// eligen 2 o 3 grupos ULV, o de actividad, y se comparan contra el grupo base.
// Usa los mismos datos que la consulta de un grupo (UC-501).
// UC-503: cada grupo comparado muestra su imagen.
import { useMemo, useState } from "react";
import type { IGetGroupImage } from "../../../../core/application/repos/usecases/group-image-usecases";
import { orgRows } from "../../../../core/application/usecases/groups/compareGroups";
import type { ActivityRecord, ActivityType } from "../../../../core/models/activity-record";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { GroupImage } from "../../../../core/models/group-image";
import type { ActivityGroup } from "../../../../core/models/group-membership";
import type { GroupDirectory, Part } from "../../hooks/group-states";
import type { CompareRequest } from "../export/export-requests";
import { Button } from "../../shared/components/button";
import { ControlBar } from "../../shared/components/control-bar";
import { ErrorCard } from "../../shared/components/error-card";
import { LinkButton } from "../../shared/components/link-button";
import { PageHeader } from "../../shared/components/page-header";
import { SegmentedControl } from "../../shared/components/segmented-control";
import { CompareResults, type Filters } from "./compare-results";
import { CompareSelect } from "./compare-select";
// UC-602: los grupos comparados se arman en compared-groups.ts (los usa la exportación).
import { comparedGroups } from "./compared-groups";
import type { ComparedGroup, Comparison, GroupKind } from "./compare-types";
import "./compare-screen.css";

const KINDS: { value: GroupKind; label: string }[] = [
    { value: "ulv", label: "Grupos ULV" },
    { value: "activity", label: "Grupos de actividad" },
];

interface GroupCompareProps {
    loading: boolean;
    directory: Part<GroupDirectory>;
    activityGroups: Part<ActivityGroup[]>;
    activities: Part<Record<ActivityType, ActivityRecord[]>>;
    anthro: Part<Anthropometric[]>;
    onReload: () => void;
    comparison: Comparison;
    onChange: (comparison: Comparison) => void;
    // Volver a la consulta de grupos.
    onBack: () => void;
    // Abrir la consulta de uno de los grupos comparados.
    onViewGroup: (kind: GroupKind, id: number) => void;
    // UC-602: exportar la comparación.
    onExport: (request: CompareRequest) => void;
    // UC-503: imágenes de los grupos.
    images: GroupImage[];
    getImage: IGetGroupImage;
}

export function GroupCompare({
    loading, directory, activityGroups, activities, anthro, onReload, comparison, onChange, onBack, onViewGroup, onExport,
    images, getImage,
}: GroupCompareProps) {
    const [filters, setFilters] = useState<Filters>({ memberType: "", gender: "" });
    const data = directory.data;
    const rows = useMemo(() => (data ? orgRows(data.groups, data.memberships) : []), [data]);
    const { kind, shown } = comparison;

    // Grupos de actividad con cuántos los integran.
    const activityList = (activityGroups.data ?? []).map((group) => ({
        id: group.activityGroupID,
        name: group.name,
        type: group.activityType,
        members: data?.memberships.filter((item) => item.activityGroupID === group.activityGroupID).length ?? 0,
    }));

    // Los elegidos que siguen existiendo.
    const chosen = comparison[kind].filter((id) => (kind === "ulv"
        ? rows.some((row) => row.group.groupID === id)
        : activityList.some((group) => group.id === id)));
    const base = Math.max(0, chosen.indexOf(comparison.base ?? -1));

    const names = chosen.map((id) => (kind === "ulv"
        ? rows.find((row) => row.group.groupID === id)!.group.name
        : activityList.find((group) => group.id === id)!.name));

    const toggle = (id: number) => onChange({
        ...comparison,
        [kind]: chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id],
    });
    const chooseBase = (id: number) => onChange({ ...comparison, base: id });

    const compared: ComparedGroup[] =
        !data ? [] : comparedGroups(data, kind, chosen, activityList, filters);

    const showing = shown && compared.length >= 2;

    return (
        // "groups" comparte los estilos de la sección Grupos.
        <div className="page groups compare">
            <LinkButton className="compare-back" onClick={onBack}>← Volver a Grupos</LinkButton>
            <PageHeader title="Comparar grupos">
                {showing && (
                    <Button onClick={() => onChange({ ...comparison, shown: false })}>Cambiar grupos</Button>
                )}
            </PageHeader>

            {loading && <p role="status">Cargando grupos...</p>}
            {directory.error && (
                <ErrorCard message={`No se pueden comparar los grupos. ${directory.error}`} onRetry={onReload} />
            )}

            {data && (showing ? (
                <CompareResults key={kind} onExport={onExport} groups={compared} base={base} isActivity={kind === "activity"}
                    filters={filters} onFilters={setFilters} activities={activities} anthro={anthro}
                    onReload={onReload} onBase={chooseBase} onViewGroup={(id) => onViewGroup(kind, id)}
                    allGroups={data.groups} images={images} getImage={getImage} />
            ) : (
                <>
                    <ControlBar>
                        <SegmentedControl label="Clase de grupo" value={kind} options={KINDS}
                            onChange={(value) => onChange({ ...comparison, kind: value })} />
                    </ControlBar>
                    {kind === "activity" && activityGroups.error ? (
                        <ErrorCard message={`No se pueden comparar los grupos de actividad. ${activityGroups.error}`}
                            onRetry={onReload} />
                    ) : (
                        <CompareSelect key={kind} rows={kind === "ulv" ? rows : null} activity={activityList}
                            chosen={chosen} names={names} base={comparison.base} onToggle={toggle} onBase={chooseBase}
                            onCompare={() => onChange({ ...comparison, shown: true })} />
                    )}
                </>
            ))}
        </div>
    );
}
