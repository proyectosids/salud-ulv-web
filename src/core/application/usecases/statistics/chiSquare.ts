// Chi cuadrada de independencia (UC-302, UC-402, UC-202 y UC-501): tabla cruzada
// de dos categorías, estadístico, valor p y fuerza de la relación.

// Hay relación cuando p es menor que este nivel de significancia.
export const SIGNIFICANCE = 0.05;

// Algo que se puede cruzar. `prepare` recibe los datos que se van a contar,
// porque los niveles y los grupos dependen de ellos.
export interface CategoryVariable<T> {
    id: string;
    label: string;
    // Texto y encabezado en el selector.
    option: string;
    group: string;
    prepare: (records: T[]) => {
        // En el orden en que se muestran.
        categories: string[];
        // null = sin dato: no se cuenta.
        read: (record: T) => string | null;
    };
}

export interface CrossTable {
    rows: string[];
    columns: string[];
    // counts[fila][columna].
    counts: number[][];
    rowTotals: number[];
    columnTotals: number[];
    total: number;
}

export interface ChiSquareResult {
    expected: number[][];
    statistic: number;
    degrees: number;
    p: number;
    // V de Cramér: de 0 (nada) a 1.
    strength: number;
    // Casillas que esperan menos de 5, y cuántas son en total.
    small: number;
    cells: number;
    // Regla de Cochran: ninguna espera menos de 1 y no más del 20 % menos de 5.
    reliable: boolean;
}

// Rangos del valor p, del más pequeño al más grande; `below` es su límite.
export const P_RANGES = [
    { below: 0.001, range: "p < 0.001", meaning: "Evidencia muy fuerte de relación" },
    { below: 0.01, range: "0.001 ≤ p < 0.01", meaning: "Evidencia fuerte de relación" },
    { below: SIGNIFICANCE, range: "0.01 ≤ p < 0.05", meaning: "Evidencia suficiente de relación" },
    { below: Infinity, range: "p ≥ 0.05", meaning: "No hay evidencia suficiente de relación" },
];

// Referencia habitual para leer la V de Cramér.
export const STRENGTH_RANGES = [
    { below: 0.1, range: "Menos de 0.10", meaning: "Muy débil" },
    { below: 0.3, range: "0.10 a 0.29", meaning: "Débil" },
    { below: 0.5, range: "0.30 a 0.49", meaning: "Moderada" },
    { below: Infinity, range: "0.50 o más", meaning: "Fuerte" },
];

export const rangeIndex = (ranges: { below: number }[], value: number) =>
    ranges.findIndex((item) => value < item.below);

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Cuántos datos hay en cada cruce. Las categorías sin datos no entran.
export function crossTable<T>(
    records: T[], rowVariable: CategoryVariable<T>, columnVariable: CategoryVariable<T>,
): CrossTable {
    const row = rowVariable.prepare(records);
    const column = columnVariable.prepare(records);
    const pairs = records.flatMap((record) => {
        const a = row.read(record);
        const b = column.read(record);
        return a == null || b == null ? [] : [{ a, b }];
    });
    const rows = [...new Set(row.categories)].filter((name) => pairs.some((pair) => pair.a === name));
    const columns = [...new Set(column.categories)].filter((name) => pairs.some((pair) => pair.b === name));
    const counts = rows.map((a) => columns.map((b) => pairs.filter((pair) => pair.a === a && pair.b === b).length));

    return {
        rows, columns, counts,
        rowTotals: counts.map(sum),
        columnTotals: columns.map((_, index) => sum(counts.map((line) => line[index]))),
        total: pairs.length,
    };
}

// Logaritmo de la función gamma (aproximación de Lanczos).
function logGamma(x: number): number {
    const factors = [76.18009172947146, -86.50532032941678, 24.01409824083091, -1.231739572450155,
        0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x;
    let series = 1.000000000190015;
    for (const factor of factors) series += factor / ++y;
    const t = x + 5.5;
    return (x + 0.5) * Math.log(t) - t + Math.log((2.5066282746310007 * series) / x);
}

// Cola superior de la gamma regularizada, Q(a, x): con a = gl / 2 y x = χ² / 2
// es el valor p. Serie para x pequeña y fracción continua para el resto.
function upperGamma(a: number, x: number): number {
    if (x <= 0) return 1;
    const scale = Math.exp(-x + a * Math.log(x) - logGamma(a));

    if (x < a + 1) {
        let term = 1 / a;
        let total = term;
        for (let n = 1; n < 500 && Math.abs(term) > Math.abs(total) * 1e-14; n++) {
            term *= x / (a + n);
            total += term;
        }
        return 1 - total * scale;
    }

    const tiny = 1e-300;
    const bounded = (value: number) => (Math.abs(value) < tiny ? tiny : value);
    let b = x + 1 - a;
    let c = 1 / tiny;
    let d = 1 / b;
    let fraction = d;
    for (let i = 1; i < 500; i++) {
        const an = -i * (i - a);
        b += 2;
        d = 1 / bounded(an * d + b);
        c = bounded(b + an / c);
        fraction *= d * c;
        if (Math.abs(d * c - 1) < 1e-14) break;
    }
    return scale * fraction;
}

// null si no hay al menos dos filas y dos columnas con datos.
export function chiSquare(table: CrossTable): ChiSquareResult | null {
    const { rows, columns, counts, rowTotals, columnTotals, total } = table;
    if (rows.length < 2 || columns.length < 2) return null;

    // Lo que habría en cada casilla si las variables no tuvieran relación.
    const expected = rowTotals.map((row) => columnTotals.map((column) => (row * column) / total));
    const statistic = sum(counts.map((line, i) =>
        sum(line.map((count, j) => (count - expected[i][j]) ** 2 / expected[i][j]))));
    const degrees = (rows.length - 1) * (columns.length - 1);
    const all = expected.flat();
    // El margen evita contar un 5 exacto como menor por los decimales.
    const small = all.filter((value) => value < 5 - 1e-9).length;

    return {
        expected, statistic, degrees,
        p: upperGamma(degrees / 2, statistic / 2),
        strength: Math.sqrt(statistic / (total * (Math.min(rows.length, columns.length) - 1))),
        small,
        cells: all.length,
        reliable: small * 5 <= all.length && all.every((value) => value >= 1 - 1e-9),
    };
}
