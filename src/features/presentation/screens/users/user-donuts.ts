// UC-202: las donas de la página de un usuario.
// UC-602: salieron de user-page.tsx para que la exportación use las mismas.
import { ACTIVITY_LABELS, RECORDING_MODE_LABELS } from "../../../../core/application/usecases/activities/activityColumns";
import { activityDataset, type Dataset } from "../../../../core/application/usecases/users/personData";
import { periodKey, type ViewMode } from "../../../../core/application/usecases/users/userPeriods";
import { NO_DATA } from "../../../../core/application/usecases/users/userLabels";
import { ACTIVITY_TYPES, type ActivityType } from "../../../../core/models/activity-record";
import type { UserData } from "../../../../core/models/user-data";
import type { DonutDatum } from "../../shared/components/donut-chart";
import type { RecordsViewProps } from "./user-records";

const slice = (label: string, count: number, tone: DonutDatum["tone"]): DonutDatum =>
    ({ key: label, label, count, tone });

// Dona de actividad: caminata por modo de registro; las demás, por tipo.
export function activityDonut(data: UserData, type: ActivityType, mode: ViewMode): RecordsViewProps["donut"] {
    return (entries, _attribute, period) => {
        if (type === "walk") {
            const count = (label: string) => entries.filter((entry) => entry.cells.recordingMode.text === label).length;
            return {
                title: "Dona · modo de registro",
                data: [
                    slice(RECORDING_MODE_LABELS.manual, count(RECORDING_MODE_LABELS.manual), "1"),
                    slice(RECORDING_MODE_LABELS.automatic, count(RECORDING_MODE_LABELS.automatic), "2"),
                    slice(NO_DATA, count(NO_DATA), "none"),
                ],
            };
        }
        // Es un conteo: no mezcla las medidas de un tipo con las de otro.
        const total = (other: ActivityType) => {
            if (other === type) return entries.length;
            const all = activityDataset(data.activities[other], other).entries;
            return period == null || mode === "each"
                ? all.length
                : all.filter((entry) => periodKey(entry.day, mode) === period).length;
        };
        return {
            title: "Dona · actividades por tipo",
            data: ACTIVITY_TYPES.map((other, index) =>
                slice(ACTIVITY_LABELS[other], total(other), (["1", "2", "3"] as const)[index])),
        };
    };
}

// Dona de antropometría: cuántos registros quedan bajo, en o sobre el rango.
export function anthroDonut(dataset: Dataset, gender: string | null): RecordsViewProps["donut"] {
    return (entries, attribute) => {
        const measure = dataset.measures[attribute];
        const values = entries.flatMap((entry) => {
            const value = entry.values[attribute];
            return value == null ? [] : [value];
        });
        const { range } = measure;
        return {
            title: `Dona · ${measure.label} por clasificación`,
            data: range
                ? [
                    slice("Bajo", values.filter((v) => v < range.min).length, "4"),
                    slice("Normal", values.filter((v) => v >= range.min && v <= range.max).length, "3"),
                    slice("Alto", values.filter((v) => v > range.max).length, "2"),
                ]
                : [slice(gender ? "Sin rango de referencia" : "Sin género registrado", values.length, "none")],
        };
    };
}
