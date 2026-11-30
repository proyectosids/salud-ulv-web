// Cuántos están Bajo, Normal o Alto según el rango de cada género.
// UC-502: salió de group-anthro.tsx para que también lo use la comparación.
import { readValue, type AttributeID } from "../../../../core/application/usecases/anthropometrics/anthroFields";
import { classify } from "../../../../core/application/usecases/anthropometrics/anthroRanges";
import type { Anthropometric } from "../../../../core/models/anthropometric";
import type { DonutDatum } from "../../shared/components/donut-chart";

export function rangeSlices(data: Anthropometric[], id: AttributeID): DonutDatum[] {
    const statuses = data.flatMap((record) => {
        const value = readValue(record, id);
        return value == null ? [] : [classify(value, id, record.gender)];
    });
    const count = (status: string | null) => statuses.filter((value) => value === status).length;
    return [
        { key: "low", label: "Bajo", count: count("Bajo"), tone: "1" },
        { key: "normal", label: "Normal", count: count("Normal"), tone: "6" },
        { key: "high", label: "Alto", count: count("Alto"), tone: "2" },
        { key: "unknown", label: "Sin clasificar (sin género)", count: count(null), tone: "none" },
    ];
}
