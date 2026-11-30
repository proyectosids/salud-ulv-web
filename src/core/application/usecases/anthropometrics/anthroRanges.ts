// Rangos normales por sexo, copiados de la app móvil (AnthroMetrics en
// salud_ulv_app/lib/src/core/models/anthropometrics.dart). Si cambian allá, hay
// que cambiarlos aquí. Altura, peso y edad no tienen rango de referencia.
import type { AttributeID } from "./anthroFields";

export type RangeStatus = "Bajo" | "Normal" | "Alto";

type Range = { min: number; max: number };

const MEN: Partial<Record<AttributeID, Range>> = {
    smm: { min: 33, max: 40 },
    fatMass: { min: 1, max: 10 },
    bodyFatPercentage: { min: 8, max: 24 },
    bmi: { min: 20, max: 30 },
    whr: { min: 0.75, max: 0.93 },
};

const WOMEN: Partial<Record<AttributeID, Range>> = {
    smm: { min: 24, max: 30 },
    fatMass: { min: 1, max: 10 },
    bodyFatPercentage: { min: 21, max: 31 },
    bmi: { min: 18.5, max: 30 },
    whr: { min: 0.55, max: 0.85 },
};

export const hasRange = (id: AttributeID) => id in MEN;

// Sin género registrado no hay rango.
export function rangeFor(id: AttributeID, gender: string | null): Range | null {
    const ranges = gender === "male" ? MEN : gender === "female" ? WOMEN : null;
    return ranges?.[id] ?? null;
}

// Los límites cuentan como normales, igual que en la app.
export function classify(value: number | null, id: AttributeID, gender: string | null): RangeStatus | null {
    const range = rangeFor(id, gender);
    if (value == null || range == null) return null;
    return value < range.min ? "Bajo" : value > range.max ? "Alto" : "Normal";
}
