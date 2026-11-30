// UC-301 y UC-302: los datos antropométricos, con su unidad y cómo leerlos.
import type { Anthropometric } from "../../../models/anthropometric";

export type FieldID = "height" | "weight" | "smm" | "fatMass" | "bodyFatPercentage" | "bmi" | "whr";
/** Atributos que se pueden graficar: las mediciones y la edad. */
export type AttributeID = FieldID | "age";

export interface AttributeInfo {
    id: AttributeID;
    label: string;
    /** "" = sin unidad. */
    unit: string;
    decimals: number;
}

export const FIELDS: (AttributeInfo & { id: FieldID })[] = [
    { id: "height", label: "Altura", unit: "cm", decimals: 1 },
    { id: "weight", label: "Peso", unit: "kg", decimals: 1 },
    { id: "smm", label: "SMM", unit: "kg", decimals: 1 },
    { id: "fatMass", label: "Masa de grasa", unit: "kg", decimals: 1 },
    { id: "bodyFatPercentage", label: "% de grasa", unit: "%", decimals: 1 },
    { id: "bmi", label: "IMC", unit: "kg/m²", decimals: 1 },
    { id: "whr", label: "ICC", unit: "", decimals: 2 },
];

export const ATTRIBUTES: AttributeInfo[] = [...FIELDS, { id: "age", label: "Edad", unit: "años", decimals: 0 }];

export const attributeInfo = (id: AttributeID) => ATTRIBUTES.find((item) => item.id === id)!;

// "IMC (kg/m²)"; "% de grasa" ya dice su unidad.
export const columnLabel = ({ label, unit }: AttributeInfo) =>
    unit === "" || label.startsWith(unit) ? label : `${label} (${unit})`;

// Sin datos avanzados: la app y la API exigen SMM, % de grasa e ICC mayores que 0.
const withoutAdvanced = (record: Anthropometric) =>
    record.smm === 0 && record.bodyFatPercentage === 0 && record.whr === 0;

// Valor de un atributo, o null si no se tiene. La masa de grasa sí puede ser 0.
export function readValue(record: Anthropometric, id: AttributeID): number | null {
    if (id === "age") return record.age;
    if (id === "fatMass") return withoutAdvanced(record) ? null : record.fatMass;
    return record[id] === 0 ? null : record[id];
}

// Los valores que existen de un atributo.
export const valuesOf = (records: Anthropometric[], id: AttributeID) =>
    records.flatMap((record) => {
        const value = readValue(record, id);
        return value == null ? [] : [value];
    });

// Número con los decimales del atributo, o `empty` si no hay dato.
export const formatValue = (value: number | null, decimals: number, empty = "Sin dato") =>
    value == null ? empty : value.toFixed(decimals);
