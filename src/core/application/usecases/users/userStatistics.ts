// Estadísticas de los atributos: edad (único numérico) y conteos.
import type { UserRecord } from "../../../models/user-record";
import { genderLabel, memberTypeLabel, NO_DATA } from "./userLabels";

// Resumen de una lista de números (aquí, edades).
export interface NumericStatistics {
    count: number;
    mean: number | null;
    median: number | null;
    /** Poblacional: se describen todos los usuarios, no una muestra. */
    deviation: number | null;
    min: number | null;
    max: number | null;
    range: number | null;
}

// Una fila de la tabla de atributos.
export interface AttributeCount {
    attribute: string;
    value: string;
    count: number;
    percentage: number;
}

// Calcula media, mediana, desviación, mínimo, máximo y rango.
export function numericStatistics(values: number[]): NumericStatistics {
    const count = values.length;
    if (count === 0) {
        return { count, mean: null, median: null, deviation: null, min: null, max: null, range: null };
    }

    // Se ordena una copia; la mediana es el valor central (o el promedio de los dos).
    const sorted = [...values].sort((a, b) => a - b);
    const mean = sorted.reduce((sum, value) => sum + value, 0) / count;
    const middle = Math.floor(count / 2);
    const median = count % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    // Desviación: raíz del promedio de las diferencias al cuadrado.
    const deviation = Math.sqrt(sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / count);
    const min = sorted[0];
    const max = sorted[count - 1];

    return { count, mean, median, deviation, min, max, range: max - min };
}

// Estadísticas de edad, ignorando a quien no la tiene.
export function ageStatistics(users: UserRecord[]): NumericStatistics {
    return numericStatistics(users.flatMap((user) => (user.age == null ? [] : [user.age])));
}

// Cuántos usuarios (y qué porcentaje) hay en cada valor de cada atributo.
export function attributeCounts(users: UserRecord[]): AttributeCount[] {
    // Atributo, valores posibles y cómo leerlo de un usuario.
    const attributes: [string, string[], (user: UserRecord) => string][] = [
        ["Género", ["Femenino", "Masculino", NO_DATA], genderLabel],
        ["Tipo de miembro", ["Estudiante", "Empleado", NO_DATA], memberTypeLabel],
        ["Grupo ULV", ["Con grupo", "Sin grupo"], (user) => (user.groupID == null ? "Sin grupo" : "Con grupo")],
        ["Fecha de nacimiento", ["Registrada", NO_DATA], (user) => (user.dateOfBirth ? "Registrada" : NO_DATA)],
    ];

    return attributes.flatMap(([attribute, values, read]) =>
        values.map((value) => {
            const count = users.filter((user) => read(user) === value).length;
            return { attribute, value, count, percentage: users.length === 0 ? 0 : (count * 100) / users.length };
        }));
}

// ---------- Estadísticas avanzadas (como la pantalla admin de la app) ----------

export interface Point {
    x: number;
    y: number;
}

export interface Bin {
    from: number;
    to: number;
    count: number;
}

// Valores que más se repiten; vacío si ninguno se repite.
export function modes(values: number[]): number[] {
    const times = new Map<number, number>();
    values.forEach((value) => times.set(value, (times.get(value) ?? 0) + 1));
    const most = Math.max(0, ...times.values());
    if (most < 2) return [];
    return [...times].filter(([, count]) => count === most).map(([value]) => value).sort((a, b) => a - b);
}

// Cuántas veces aparece cada entero, del menor al mayor (incluye los que faltan).
export function frequencies(values: number[]): Point[] {
    if (values.length === 0) return [];
    const min = Math.min(...values);
    const max = Math.max(...values);
    return Array.from({ length: max - min + 1 }, (_, index) => ({
        x: min + index,
        y: values.filter((value) => value === min + index).length,
    }));
}

// Intervalos del histograma. El ancho sigue la regla de la app (Freedman-Diaconis),
// redondeado a entero porque las edades son enteras.
export function histogram(values: number[]): Bin[] {
    if (values.length === 0) return [];
    const sorted = [...values].sort((a, b) => a - b);
    const quantile = (q: number) => sorted[Math.round((sorted.length - 1) * q)];
    const iqr = quantile(0.75) - quantile(0.25);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const width = Math.max(1, Math.ceil((2 * iqr) / Math.cbrt(sorted.length) || (max - min) / 10));
    const total = Math.floor((max - min) / width) + 1;

    return Array.from({ length: total }, (_, index) => {
        const from = min + index * width;
        const to = from + width;
        return { from, to, count: sorted.filter((value) => value >= from && value < to).length };
    });
}

// Frecuencia que tendría una distribución normal en `x`, para la curva del histograma.
export function normalFrequency(x: number, mean: number, deviation: number, count: number, width: number): number {
    const z = (x - mean) / deviation;
    return (Math.exp(-0.5 * z * z) / (deviation * Math.sqrt(2 * Math.PI))) * count * width;
}

// Inversa de la normal estándar (aproximación de Acklam), para la gráfica Q-Q.
function inverseNormal(p: number): number {
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const tail = (q: number) =>
        (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
        / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);

    if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
    if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));

    const q = p - 0.5;
    const r = q * q;
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q)
        / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Normalidad (Q-Q): cada valor ordenado contra el que esperaría una normal.
export function normalityPoints(values: number[]): Point[] {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted.map((value, index) => ({ x: inverseNormal((index + 0.5) / sorted.length), y: value }));
}

// Recta de mínimos cuadrados; null si no hay al menos dos puntos distintos en x.
export function linearRegression(points: Point[]): { slope: number; intercept: number } | null {
    const n = points.length;
    const meanX = points.reduce((sum, point) => sum + point.x, 0) / n;
    const meanY = points.reduce((sum, point) => sum + point.y, 0) / n;
    const spread = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
    if (n < 2 || spread === 0) return null;

    const slope = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0) / spread;
    return { slope, intercept: meanY - slope * meanX };
}

// Cuentas creadas en cada mes, sin saltarse los meses sin registros.
export function registrationsByMonth(users: UserRecord[]): { label: string; count: number }[] {
    const months = users.flatMap((user) => {
        if (!user.registeredAt) return [];
        const date = new Date(user.registeredAt);
        return [date.getFullYear() * 12 + date.getMonth()];
    });
    if (months.length === 0) return [];

    const first = Math.min(...months);
    return Array.from({ length: Math.max(...months) - first + 1 }, (_, index) => {
        const month = first + index;
        const date = new Date(Math.floor(month / 12), month % 12, 1);
        return {
            label: date.toLocaleDateString("es-MX", { month: "short", year: "2-digit" }),
            count: months.filter((value) => value === month).length,
        };
    });
}
