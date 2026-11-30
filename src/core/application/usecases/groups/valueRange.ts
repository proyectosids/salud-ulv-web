// UC-501: "filtrar por valor": un atributo del listado entre un mínimo y un máximo.

export interface ValueRange {
    attribute: string;
    // Texto de los campos; "" = sin límite.
    min: string;
    max: string;
}

// Sin límites no filtra; con alguno, lo que no tiene dato queda fuera.
export function inRange(value: number | null, range: ValueRange): boolean {
    const min = range.min.trim() === "" ? null : Number(range.min);
    const max = range.max.trim() === "" ? null : Number(range.max);
    if (min == null && max == null) return true;
    if (value == null) return false;
    return (min == null || value >= min) && (max == null || value <= max);
}
