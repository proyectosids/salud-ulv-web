// UC-202: semanas (de lunes a domingo), meses y años de los datos de una persona.

export type PeriodMode = "week" | "month" | "year";
// "each" = datos individuales.
export type ViewMode = "each" | PeriodMode;

const DAY_MS = 86_400_000;

export const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto",
    "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// Un día del calendario como número (sin horas ni zona horaria); `month` va de 0 a 11.
export const dayNumber = (year: number, month: number, day: number) => Date.UTC(year, month, day) / DAY_MS;

// Se lee siempre con los métodos UTC, que devuelven el mismo día que se guardó.
const toDate = (day: number) => new Date(day * DAY_MS);

const two = (value: number) => String(value).padStart(2, "0");

export const shortDay = (day: number) => `${two(toDate(day).getUTCDate())}/${two(toDate(day).getUTCMonth() + 1)}`;
export const fullDay = (day: number) => `${shortDay(day)}/${toDate(day).getUTCFullYear()}`;

// Identificador del periodo al que pertenece un día.
export function periodKey(day: number, mode: PeriodMode): number {
    const date = toDate(day);
    // La semana se identifica por su lunes.
    if (mode === "week") return day - ((date.getUTCDay() + 6) % 7);
    return mode === "month" ? date.getUTCFullYear() * 12 + date.getUTCMonth() : date.getUTCFullYear();
}

export const shiftPeriod = (key: number, mode: PeriodMode, steps: number) => key + steps * (mode === "week" ? 7 : 1);

export function periodLabel(key: number, mode: PeriodMode): string {
    if (mode === "week") return `Semana del ${fullDay(key)} al ${fullDay(key + 6)}`;
    return mode === "month" ? `${MONTH_NAMES[key % 12]} ${Math.floor(key / 12)}` : `Año ${key}`;
}

// En qué se divide un periodo para graficarlo: días, o meses en el año.
export function periodSlots(key: number, mode: PeriodMode): { labels: string[]; slotOf: (day: number) => number } {
    if (mode === "week") {
        return { labels: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"], slotOf: (day) => day - key };
    }
    if (mode === "month") {
        const days = new Date(Date.UTC(Math.floor(key / 12), (key % 12) + 1, 0)).getUTCDate();
        return {
            labels: Array.from({ length: days }, (_, index) => String(index + 1)),
            slotOf: (day) => toDate(day).getUTCDate() - 1,
        };
    }
    return { labels: MONTH_NAMES.map((name) => name.slice(0, 3)), slotOf: (day) => toDate(day).getUTCMonth() };
}

// Periodos que se pueden elegir: desde el primer dato hasta hoy, el más nuevo primero.
export function periodChoices(days: number[], today: number, mode: PeriodMode): number[] {
    if (days.length === 0) return [];
    const first = periodKey(Math.min(...days), mode);
    const last = Math.max(periodKey(Math.max(...days), mode), periodKey(today, mode));
    const choices: number[] = [];
    for (let key = last; key >= first; key = shiftPeriod(key, mode, -1)) choices.push(key);
    return choices;
}
